"""Measures JavaScript function bodies with a string, template, regex and comment aware brace scanner.

The counting rule is the Monkey C one: a body is counted between the line of its opening brace and
the line of its closing brace, the closing line counts too when code precedes the brace on it, and
blank and comment only lines never count. Functions are `function` declarations and expressions,
class and object methods and arrow functions with a block body. Names are qualified by the
enclosing classes and functions (`MatchState.apply`); an arrow takes the name it is assigned to, or
`<arrow>` when it is passed straight to a call.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from enum import Enum, auto
from typing import TYPE_CHECKING

from function_length_model import BraceBody, MeasuredFunction

if TYPE_CHECKING:
    from collections.abc import Callable

IDENTIFIER = r"[\w$#]+"
# One level of nested parentheses covers default values such as `(limit = max(a, b))`.
PARAMETERS = r"\((?:[^()]|\([^()]*\))*\)"
FUNCTION_HEADER = re.compile(rf"\bfunction\b\s*\*?\s*(?P<name>{IDENTIFIER})?\s*{PARAMETERS}\s*$")
CLASS_HEADER = re.compile(rf"\bclass\s+(?P<name>{IDENTIFIER})")
ARROW_HEADER = re.compile(rf"(?:{PARAMETERS}|{IDENTIFIER})\s*=>\s*$")
METHOD_HEADER = re.compile(
    rf"(?:^|[\s,;*])(?:(?:static|async|get|set)\s+)*\*?\s*(?P<name>{IDENTIFIER})\s*{PARAMETERS}\s*$"
)
# The negative lookbehind keeps comparisons such as `a == (b) => ...` from passing for assignments.
ASSIGNMENT_TARGET = re.compile(rf"(?P<name>{IDENTIFIER})\s*(?<![=!<>])[=:]\s*(?:async\s+)?$")
# Control statements share the `keyword (...) {` shape of a method header but open plain blocks.
CONTROL_KEYWORDS = frozenset({"if", "for", "while", "switch", "catch", "with"})
ANONYMOUS_FUNCTION = "<function>"
ANONYMOUS_ARROW = "<arrow>"

# A slash starts a regex literal where an operand is expected, which is after these characters and
# keywords; anywhere else it divides.
REGEX_PRECEDERS = frozenset("(,=:[!&|?{};+-*%<>~^")
REGEX_KEYWORD = re.compile(r"(?:^|[^\w$.])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$")

LINE_COMMENT = "//"
BLOCK_COMMENT_OPEN = "/*"
BLOCK_COMMENT_CLOSE = "*/"
INTERPOLATION_OPEN = "${"
ESCAPE = "\\"
REGEX_DELIMITER = "/"
REGEX_CLASS_OPEN = "["
REGEX_CLASS_CLOSE = "]"
STATEMENT_BREAKS = frozenset(";{}")


class Mode(Enum):
    CODE = auto()
    SINGLE_QUOTED = auto()
    DOUBLE_QUOTED = auto()
    TEMPLATE = auto()
    REGEX = auto()
    REGEX_CLASS = auto()
    BLOCK_COMMENT = auto()


LITERAL_OPENERS = {"'": Mode.SINGLE_QUOTED, '"': Mode.DOUBLE_QUOTED, "`": Mode.TEMPLATE}
QUOTE_CLOSERS = {Mode.SINGLE_QUOTED: "'", Mode.DOUBLE_QUOTED: '"'}
# A regex literal cannot span lines, so a slash the heuristic misread as a regex ends with its line.
LINE_BOUND_MODES = frozenset({Mode.REGEX, Mode.REGEX_CLASS})


class FrameKind(Enum):
    FUNCTION = auto()
    CLASS = auto()
    BLOCK = auto()
    EXPRESSION = auto()
    INTERPOLATION = auto()


NAMED_KINDS = frozenset({FrameKind.FUNCTION, FrameKind.CLASS})
# Braces met inside an open parenthesis or bracket (default values, destructured parameters, object
# arguments) sit in the middle of a statement, so the statement prefix resumes after them.
PREFIX_KEEPING_KINDS = frozenset({FrameKind.EXPRESSION, FrameKind.INTERPOLATION})
OPENING_GROUPERS = ("(", "[")
CLOSING_GROUPERS = (")", "]")


@dataclass(frozen=True)
class Header:
    kind: FrameKind
    name: str
    offset: int


@dataclass(frozen=True)
class Frame:
    kind: FrameKind
    name: str
    header_line: int
    open_line: int
    saved_prefix: str = ""


def function_header(prefix: str) -> Header | None:
    match = FUNCTION_HEADER.search(prefix)
    return None if match is None else named_or_assigned(prefix, match, ANONYMOUS_FUNCTION)


def class_header(prefix: str) -> Header | None:
    match = CLASS_HEADER.search(prefix)
    return None if match is None else Header(FrameKind.CLASS, match["name"], match.start("name"))


def arrow_header(prefix: str) -> Header | None:
    match = ARROW_HEADER.search(prefix)
    return None if match is None else named_or_assigned(prefix, match, ANONYMOUS_ARROW)


def method_header(prefix: str) -> Header | None:
    match = METHOD_HEADER.search(prefix)
    if match is None or match["name"] in CONTROL_KEYWORDS:
        return None
    return Header(FrameKind.FUNCTION, match["name"], match.start("name"))


def named_or_assigned(prefix: str, match: re.Match[str], placeholder: str) -> Header:
    own_name = match.groupdict().get("name")
    if own_name:
        return Header(FrameKind.FUNCTION, own_name, match.start("name"))
    target = ASSIGNMENT_TARGET.search(prefix, 0, match.start())
    if target is not None:
        return Header(FrameKind.FUNCTION, target["name"], target.start("name"))
    return Header(FrameKind.FUNCTION, placeholder, match.start())


HEADER_RECOGNIZERS: tuple[Callable[[str], Header | None], ...] = (
    function_header,
    class_header,
    arrow_header,
    method_header,
)


def recognize_header(prefix: str) -> Header:
    for recognizer in HEADER_RECOGNIZERS:
        header = recognizer(prefix)
        if header is not None:
            return header
    return Header(FrameKind.BLOCK, "", len(prefix))


def is_inside_group(prefix: str) -> bool:
    opened = sum(prefix.count(grouper) for grouper in OPENING_GROUPERS)
    return opened > sum(prefix.count(grouper) for grouper in CLOSING_GROUPERS)


def allows_regex(prefix: str) -> bool:
    code = prefix.rstrip()
    return not code or code[-1] in REGEX_PRECEDERS or REGEX_KEYWORD.search(code) is not None


class JavaScriptScanner:
    """Walks a source file once, tracking the stack of literal modes and the stack of open braces."""

    def __init__(self) -> None:
        self.modes: list[Mode] = [Mode.CODE]
        self.prefix = ""
        self.prefix_line = 1
        self.frames: list[Frame] = []
        self.code_lines: set[int] = set()
        self.measured: list[MeasuredFunction] = []
        self.line_number = 0
        self.has_code_on_line = False
        self.handlers = self.mode_handlers()

    def mode_handlers(self) -> dict[Mode, Callable[[str, int], int]]:
        return {
            Mode.CODE: self.step_code,
            Mode.SINGLE_QUOTED: self.step_quoted,
            Mode.DOUBLE_QUOTED: self.step_quoted,
            Mode.TEMPLATE: self.step_template,
            Mode.REGEX: self.step_regex,
            Mode.REGEX_CLASS: self.step_regex_class,
            Mode.BLOCK_COMMENT: self.step_block_comment,
        }

    def scan(self, source: str) -> list[MeasuredFunction]:
        for number, text in enumerate(source.splitlines(), start=1):
            self.line_number = number
            self.has_code_on_line = False
            self.scan_characters(text)
            self.end_line()
        return self.measured

    def scan_characters(self, text: str) -> None:
        index = 0
        while index < len(text):
            index = self.handlers[self.modes[-1]](text, index)

    def end_line(self) -> None:
        while self.modes[-1] in LINE_BOUND_MODES:
            self.modes.pop()
        self.prefix += "\n"

    def step_block_comment(self, text: str, index: int) -> int:
        if text.startswith(BLOCK_COMMENT_CLOSE, index):
            self.modes.pop()
            return index + len(BLOCK_COMMENT_CLOSE)
        return index + 1

    def step_quoted(self, text: str, index: int) -> int:
        self.mark_code(text[index])
        if text[index] == ESCAPE:
            return index + 2
        if text[index] == QUOTE_CLOSERS[self.modes[-1]]:
            self.modes.pop()
        return index + 1

    def step_template(self, text: str, index: int) -> int:
        self.mark_code(text[index])
        if text[index] == ESCAPE:
            return index + 2
        if text.startswith(INTERPOLATION_OPEN, index):
            self.open_interpolation()
            return index + len(INTERPOLATION_OPEN)
        if text[index] == "`":
            self.modes.pop()
        return index + 1

    def step_regex(self, text: str, index: int) -> int:
        self.mark_code(text[index])
        if text[index] == ESCAPE:
            return index + 2
        if text[index] == REGEX_CLASS_OPEN:
            self.modes.append(Mode.REGEX_CLASS)
        elif text[index] == REGEX_DELIMITER:
            self.modes.pop()
        return index + 1

    def step_regex_class(self, text: str, index: int) -> int:
        self.mark_code(text[index])
        if text[index] == ESCAPE:
            return index + 2
        if text[index] == REGEX_CLASS_CLOSE:
            self.modes.pop()
        return index + 1

    def step_code(self, text: str, index: int) -> int:
        if text.startswith(LINE_COMMENT, index):
            return len(text)
        if text.startswith(BLOCK_COMMENT_OPEN, index):
            self.modes.append(Mode.BLOCK_COMMENT)
            return index + len(BLOCK_COMMENT_OPEN)
        character = text[index]
        if character.isspace():
            self.prefix += " "
        else:
            self.read_code_character(character)
        return index + 1

    def read_code_character(self, character: str) -> None:
        self.enter_literal(character)
        if character in STATEMENT_BREAKS:
            self.end_statement(character)
        else:
            self.extend_prefix(character)
        # Marked last so that a closing brace alone on its line does not count as code before it.
        self.mark_code(character)

    def enter_literal(self, character: str) -> None:
        if character == REGEX_DELIMITER and allows_regex(self.prefix):
            self.modes.append(Mode.REGEX)
        elif character in LITERAL_OPENERS:
            self.modes.append(LITERAL_OPENERS[character])

    def extend_prefix(self, character: str) -> None:
        if not self.prefix.strip():
            self.prefix = ""
            self.prefix_line = self.line_number
        self.prefix += character

    def end_statement(self, character: str) -> None:
        opened = self.frame_from_prefix() if character == "{" else None
        self.prefix = ""
        if opened is not None:
            self.frames.append(opened)
        if character == "}" and self.frames:
            self.close_frame(self.frames.pop())

    def frame_from_prefix(self) -> Frame:
        header = recognize_header(self.prefix)
        if header.kind is FrameKind.BLOCK and is_inside_group(self.prefix):
            return self.prefix_keeping_frame(FrameKind.EXPRESSION)
        header_line = self.prefix_line + self.prefix[: header.offset].count("\n")
        return Frame(header.kind, header.name, header_line, self.line_number)

    def prefix_keeping_frame(self, kind: FrameKind) -> Frame:
        return Frame(kind, "", self.line_number, self.line_number, self.prefix)

    def open_interpolation(self) -> None:
        # A template sits in the middle of a statement too, so its prefix resumes after the `}`.
        self.frames.append(self.prefix_keeping_frame(FrameKind.INTERPOLATION))
        self.modes.append(Mode.CODE)
        self.prefix = ""

    def close_frame(self, frame: Frame) -> None:
        if frame.kind in PREFIX_KEEPING_KINDS:
            self.prefix = frame.saved_prefix
        if frame.kind is FrameKind.INTERPOLATION:
            self.modes.pop()
        elif frame.kind is FrameKind.FUNCTION:
            self.record_function(frame)

    def record_function(self, frame: Frame) -> None:
        body = BraceBody(frame.open_line, self.line_number, self.has_code_on_line)
        name = ".".join([*self.scope_names(), frame.name])
        self.measured.append(MeasuredFunction(name, frame.header_line, body.length(self.code_lines)))

    def scope_names(self) -> list[str]:
        return [frame.name for frame in self.frames if frame.kind in NAMED_KINDS]

    def mark_code(self, character: str) -> None:
        if not character.isspace():
            self.has_code_on_line = True
            self.code_lines.add(self.line_number)


def measure(source: str) -> list[MeasuredFunction]:
    return JavaScriptScanner().scan(source)
