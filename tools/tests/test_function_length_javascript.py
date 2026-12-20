"""Tests for tools/function_length_javascript.py."""

from __future__ import annotations

import pytest

import check_function_length as checker
from function_length_javascript import measure
from function_length_model import MeasuredFunction

LIMIT = checker.load_config().limit


def statements(count: int, indent: str = "  ") -> str:
    return "".join(f"{indent}const value{index} = {index};\n" for index in range(count))


def lengths(source: str) -> dict[str, int]:
    return {function.name: function.length for function in measure(source)}


def test_declarations_and_exported_async_functions_are_measured() -> None:
    source = (
        f"export function build(match) {{\n{statements(LIMIT + 1)}}}\n"
        f"async function load() {{\n{statements(2)}}}\n"
        f"export async function* stream() {{\n{statements(1)}}}\n"
    )

    assert lengths(source) == {"build": LIMIT + 1, "load": 2, "stream": 1}


def test_class_methods_are_qualified_by_their_class() -> None:
    source = (
        "export class Match extends Base {\n"
        f"  constructor(rules) {{\n{statements(2, '    ')}  }}\n"
        "  get total() {\n    return 1;\n  }\n"
        "  static async from(raw = parse(text)) {\n    return raw;\n  }\n"
        "  handle = (event) => {\n    go(event);\n  };\n"
        "}\n"
    )

    assert lengths(source) == {"Match.constructor": 2, "Match.total": 1, "Match.from": 1, "Match.handle": 1}


def test_object_literal_methods_and_assigned_arrows_take_their_property_name() -> None:
    source = (
        "function make() {\n  return {\n    size: 1,\n    load(path) {\n      read(path);\n    },\n"
        "    save: async (data) => {\n      write(data);\n    },\n  };\n}\n"
        "const handler = async event => {\n  go(event);\n};\n"
        "const legacy = function () {\n  go();\n};\n"
    )

    assert lengths(source) == {"make.load": 1, "make.save": 1, "make": 9, "handler": 1, "legacy": 1}


def test_arrows_passed_to_calls_are_named_after_the_enclosing_function() -> None:
    source = "function run(items) {\n  items.forEach((item) => {\n    use(item);\n  });\n}\n"

    assert lengths(source) == {"run.<arrow>": 1, "run": 3}


def test_anonymous_function_expressions_get_a_placeholder_name() -> None:
    assert lengths("register(function () {\n  go();\n});\n") == {"<function>": 1}


def test_control_blocks_and_object_literals_belong_to_their_function() -> None:
    body = (
        "  if (ready && check(a)) {\n    go();\n  } else if (late) {\n    wait();\n  } else {\n    stop();\n  }\n"
        "  for (const [key, value] of Object.entries(map)) {\n    use(key, value);\n  }\n"
        "  try {\n    risky();\n  } catch (error) {\n    log(error);\n  }\n"
        "  switch (kind) {\n    case 1: {\n      one();\n    }\n  }\n"
        "  const options = { a: 1, b: { c: 2 } };\n"
    )

    measured = lengths(f"function decide() {{\n{body}}}\n")

    assert measured == {"decide": body.count("\n")}


def test_blank_and_comment_lines_do_not_count() -> None:
    body = "\n  // why\n  /* first\n     second */\n  go(); // trailing\n  /* a */ stop();\n"

    assert lengths(f"function quiet() {{\n{body}}}\n") == {"quiet": 2}


def test_braces_inside_strings_are_ignored() -> None:
    body = "  const text = \"}{ \\\" }\";\n  const brace = '}\\'{';\n"

    assert lengths(f"function strings() {{\n{body}}}\n") == {"strings": 2}


def test_template_literals_with_nested_interpolations_keep_braces_balanced() -> None:
    body = (
        '  const html = `<p class="${css({ a: 1 })}">}\n'
        "\n"
        "    ${items.map((item) => `<li>${item.name}{</li>`).join('')}\n"
        "  \\${ not code }`;\n"
        "  go();\n"
    )

    assert lengths(f"function render() {{\n{body}}}\n") == {"render": 4}


def test_arrow_header_resumes_after_an_interpolation() -> None:
    source = "const label = `${name}`, show = () => {\n  go();\n};\n"

    assert lengths(source) == {"show": 1}


@pytest.mark.parametrize(
    "statement",
    [
        "  const pattern = /[{}\"'`]\\/{/g;",
        "  return /}{/.test(text);",
        "  const fixed = text.replace(/[/\\]]{/, '');",
        "  const ratio = (width / 2) / height; const more = { a: 1 };",
        "  const half = total / 2 /* } */;",
    ],
)
def test_regex_literals_and_divisions_keep_braces_balanced(statement: str) -> None:
    assert lengths(f"function match(text) {{\n{statement}\n  go();\n}}\n") == {"match": 2}


def test_a_misread_regex_ends_with_its_line() -> None:
    source = "function odd(value) {\n  value++ / 2;\n  go();\n}\n"

    assert lengths(source) == {"odd": 2}


def test_braces_inside_parentheses_keep_the_header() -> None:
    source = (
        "const draw = ({ width, height } = {}) => {\n  paint(width, height);\n};\n"
        "render({ title: 'x' }, [{ a: 1 }], (event) => {\n  go(event);\n});\n"
    )

    assert lengths(source) == {"draw": 1, "<arrow>": 1}


def test_multi_line_signatures_report_the_name_line() -> None:
    source = "export function checks(\n  logger,\n  options = {},\n) {\n  return true;\n}\n"

    assert measure(source) == [MeasuredFunction("checks", 1, 1)]


def test_the_closing_line_counts_when_code_precedes_the_brace() -> None:
    assert lengths("function tight() {\n  go();\n  stop(); }\n") == {"tight": 2}


def test_one_liners_have_an_empty_body() -> None:
    assert lengths("const noop = () => { return; };\n") == {"noop": 0}


def test_a_stray_closing_brace_is_harmless() -> None:
    assert lengths("}\nfunction late() {\n  go();\n}\n") == {"late": 1}
