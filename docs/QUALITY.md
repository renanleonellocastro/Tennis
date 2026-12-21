# Quality bar

These rules apply to all production code: the app in `source/`, the Python scripts and tools in `scripts/` and `tools/` and the web viewer in `viewer/js`. Tests (`tests`, `tools/tests`, `viewer/tests`) and generated code (`source/generated`) are out of scope.

## Rules

1. **Short functions.** Every function and method body has at most 12 lines. Blank lines and comment only lines do not count, and neither does a signature split over several lines.
   * Monkey C: the count runs between the line of the opening brace and the line of the closing brace; the closing line counts only when code precedes the brace on it.
   * Python: the count runs from the first statement of the body to the last line of the function.
   * JavaScript: the same rule as Monkey C, for `function` declarations, class and object methods and arrow functions with a block body.
   * To fit, extract well named helpers. Never chain statements with semicolons, never write an unreadable one liner or a giant ternary to cheat the count.
2. **Single responsibility** for every function, class and module. A function does one thing at one level of abstraction, and its name says exactly what it does.
3. **All of SOLID**, not only the S:
   * **S**: single responsibility at module level too (scoring, persistence, recording and each view stay apart).
   * **O**: new behavior arrives through new strategies, delegates, dispatch tables or composition, never by growing an `if`/`else if` chain.
   * **L**: every subclass, delegate and fake honors the full contract of what it replaces (same errors, same invariants).
   * **I**: small focused interfaces; a view or delegate receives only what it uses; no god modules and no catch all `utils`.
   * **D**: logic depends on abstractions; time, storage, the UI stack and randomness are passed in at the edge, which is what keeps the logic unit testable. No hidden globals.
4. **Meaningful names.** No abbreviations beyond the universal ones (`id`, `url`, `api`, `ui`, `fit`); no single letter names outside tiny loops, lambdas and comprehensions; booleans read as predicates (`is`, `has`, `can`, `should`); functions are verbs, classes are nouns.
5. **No dead code, no commented out code, no duplicated logic** (extract the shared part), no magic numbers or strings (use named constants; text the user sees always comes from the string resources), no broad `except`.
6. **Comments explain why**, never what. Docstrings only where the contract is not obvious.
7. **Refactoring never changes behavior.** The only exception is a real bug fix: first a test that shows the bug, then the fix, and the commit says what changed. Generated files (`Strings.mc`, the tables in `resources/texts/`, the launcher icon) must stay byte for byte identical after a refactor of their generator.

Also: DRY, KISS and YAGNI; high cohesion and low coupling; the Law of Demeter (no long call chains through other objects); tell, don't ask; command query separation; guard clauses and fail fast; immutability by default (frozen dataclasses, `const`); pure functions for logic; composition over inheritance; explicit errors; no boolean flag parameters that switch behavior (split the function); consistent module structure and file naming.

Tests keep covering everything testable (see [TESTING.md](TESTING.md)); the tools keep 100% line and branch coverage. A test may pass 12 lines only for a parametrization table or a fixture; test helpers follow the same naming and single responsibility rules.

## How `make check` enforces it

`make check` runs, in this order:

1. `make resources-check`: every XML file parses, the six string catalogs have the same ids and the generated string files (`source/generated/Strings.mc`, `resources/texts/`) are up to date.
2. `make audit`: every Toybox symbol the app uses exists on every target device.
3. `make build-shapes`: a build at type check level 2 with warnings on, for one device per screen shape (fr55, venu2, venusq2).
4. `make lint-tools`: `ruff` and `mypy --strict` on the tools.
5. `make test-tools`: the tool tests at 100% coverage.
6. `make test-viewer`: the web viewer tests at 100% line coverage.
7. `make test-service`: the stats service unit and integration tests at 100% line, branch and function coverage.
8. `make test-service-e2e`: the stats service in headless Chromium, with an axe check of each page (needs `make service-setup` once).
9. `make function-length-gate`: fails when any production function passes 12 lines. There is no baseline and no exception list.

The simulator suite needs a running simulator, so it stays a separate step: `make sim`, then `make test`. CI runs the same gates.

`make build-all` compiles the app for every device in `manifest.xml` (80 today) at the same type check level, each device in its own folder under `bin/all/`. It prints one `PASS` or `FAIL` line per device with the compiler output of each failure, and exits with an error when any device fails. It takes about a minute and a half on a laptop (`BUILD_ALL_OPTIONS="--jobs 4"` sets how many compile at once; device ids there limit the run), so it is not part of `make check` or of the CI of each push: run it before each release and after any change to `manifest.xml`. The release workflow runs it on every version tag, before it builds the package.

`make function-length` prints the full function length report, longest first, without failing.

The checker lives in `tools/check_function_length.py`, with one measurer per language (`tools/function_length_python.py` through the `ast` module, `tools/function_length_monkeyc.py`, a string and comment aware brace scanner that qualifies names by module and class, and `tools/function_length_javascript.py`, the same kind of scanner that also understands template literals and regex literals and names arrow functions after what they are assigned to). The settings (limit, measured folders, languages and exclusions) live in `tools/function_length.json`. The tools run through `uv`, which installs Python 3.12 and the development dependencies from `pyproject.toml` on first use.
