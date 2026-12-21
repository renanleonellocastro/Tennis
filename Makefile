# Developer entry points. Requires the Connect IQ SDK; see CONTRIBUTING.md
# for the one time setup (SDK, device files and a signing key).

DEVICE ?= fr55
KEY ?= $(HOME)/.garmin-keys/developer_key.der
TYPE_CHECK ?= 2
# Extra compiler options of `make build`. `BUILD_OPTIONS=-r` makes the
# release build that the store package holds: it takes less memory on the
# watch, and an error report carries no line numbers.
BUILD_OPTIONS ?=
# One device per screen shape: small round MIP, round AMOLED, rectangular.
SHAPE_DEVICES ?= fr55 venu2 venusq2

SDK_BIN := $(shell connect-iq-sdk-manager sdk current-path --bin 2>/dev/null)
ifeq ($(SDK_BIN),)
SDK_BIN := $(shell ls -d "$(HOME)/Library/Application Support/Garmin/ConnectIQ/Sdks"/*/bin 2>/dev/null | sort | tail -1)
endif

MONKEYC = "$(SDK_BIN)/monkeyc"
MONKEYDO = "$(SDK_BIN)/monkeydo"
SIMULATOR = "$(SDK_BIN)/connectiq"

UV ?= uv
RUN = $(UV) run --frozen
TOOLS_COVERAGE = --cov=tools --cov-branch --cov-report=term-missing --cov-fail-under=100
NODE ?= node

.PHONY: help key build build-shapes build-all test-build test sim package strings icon key-labels clean \
	resources-check audit lint-tools test-tools test-viewer viewer-fixtures viewer-serve function-length function-length-gate check \
	service-setup test-service test-service-e2e service-fixtures service-serve service-screens

help:
	@echo "Targets:"
	@echo "  key            Generate a developer signing key (once)"
	@echo "  build          Compile a debug build for DEVICE (default: fr55); BUILD_OPTIONS=-r for a release build"
	@echo "  build-shapes   Compile for one device per screen shape"
	@echo "  build-all      Compile for every device in manifest.xml, one result per device"
	@echo "  test-build     Compile the unit test build for DEVICE"
	@echo "  sim            Launch the Connect IQ simulator"
	@echo "  test           Run unit tests on the simulator (start 'make sim' first)"
	@echo "  package        Build the store ready .iq package (all devices)"
	@echo "  strings        Regenerate the string tables from the strings.xml files"
	@echo "  icon           Regenerate the launcher icon"
	@echo "  key-labels     Regenerate the images of the key labels"
	@echo "  check          Run every local quality gate (see docs/QUALITY.md)"
	@echo "  test-viewer    Run the web viewer tests at 100% line coverage (Node 22 or later)"
	@echo "  viewer-fixtures  Regenerate the viewer parity fixtures from the Python converter"
	@echo "  viewer-serve   Serve the web viewer on http://localhost:8000"
	@echo "  service-setup  Install the test packages of the stats service and its headless browser (once)"
	@echo "  test-service   Run the stats service unit and integration tests at 100% coverage (Node 24 or later)"
	@echo "  test-service-e2e  Run the stats service tests in a headless browser, with accessibility checks"
	@echo "  service-fixtures  Regenerate the synthetic FIT files of the stats service tests"
	@echo "  service-serve  Run the stats service on http://localhost:8080 with emails written to service/data/mail"
	@echo "  service-screens  Screenshot the main pages at 390 px, light and dark, into SCREENS_DIR"
	@echo "  function-length  List functions over 12 lines, longest first"
	@echo "  clean          Remove build output"

key:
	@mkdir -p $(dir $(KEY))
	@test -f $(KEY) || ( \
		openssl genrsa -out $(KEY:.der=.pem) 4096 && \
		openssl pkcs8 -topk8 -inform PEM -outform DER \
			-in $(KEY:.der=.pem) -out $(KEY) -nocrypt && \
		echo "Developer key created at $(KEY)" )

build: key
	@mkdir -p bin
	$(MONKEYC) -f monkey.jungle -d $(DEVICE) -o bin/Tennis-$(DEVICE).prg \
		-y $(KEY) -w -l $(TYPE_CHECK) $(BUILD_OPTIONS)

build-shapes:
	@for device in $(SHAPE_DEVICES); do \
		$(MAKE) --no-print-directory build DEVICE=$$device || exit 1; \
	done

# Every manifest device on its own, so one run names each device that fails.
# About a minute and a half on a laptop and longer on a CI runner, so it is a
# release step and not part of `make check`.
build-all: key
	python3 scripts/build_all_devices.py --monkeyc $(MONKEYC) --key $(KEY) \
		--type-check $(TYPE_CHECK) $(BUILD_ALL_OPTIONS)

# The unit test build adds the tests folder through tests.jungle; the app
# builds read monkey.jungle alone, so no test code reaches the watch.
test-build: key
	@mkdir -p bin
	$(MONKEYC) -f "monkey.jungle;tests.jungle" -d $(DEVICE) -o bin/Tennis-tests.prg \
		-y $(KEY) -w -l $(TYPE_CHECK) --unit-test

sim:
	$(SIMULATOR) &

# monkeydo's exit code is unreliable; gate on the printed result summary.
test: test-build
	@$(MONKEYDO) bin/Tennis-tests.prg $(DEVICE) -t | tee bin/test-output.log; \
	grep -q "^PASSED" bin/test-output.log && ! grep -qE "^FAILED|^ERRORED" bin/test-output.log

package: key
	@mkdir -p dist
	$(MONKEYC) -e -f monkey.jungle -o dist/Tennis.iq -y $(KEY) -r -w

strings:
	python3 scripts/generate_strings.py

# Pillow is fetched by uv for this run only.
icon:
	$(UV) run --frozen --with pillow python scripts/generate_icon.py

clean:
	rm -rf bin dist

# The images of the key labels, for the watches that cannot draw text along
# the round edge. Run it after changing the text or the place of a label.
key-labels:
	$(RUN) python tools/key_labels.py

# XML validity, string catalogs in sync, the generated table and the images
# of the key labels up to date.
resources-check:
	python3 scripts/check_resources.py
	$(RUN) python tools/key_labels.py --check

audit:
	python3 scripts/audit_api_usage.py

lint-tools:
	$(RUN) ruff check tools
	$(RUN) ruff format --check tools
	MYPYPATH=tools $(RUN) mypy --strict tools

test-tools:
	$(RUN) pytest tools/tests -q -p no:cacheprovider -o pythonpath=tools $(TOOLS_COVERAGE)

# The web viewer (viewer/, docs/VIEWER.md): its tests run on the Node built in test runner, no packages.
test-viewer:
	cd viewer && $(NODE) --test --experimental-test-coverage --test-coverage-lines=100 --test-coverage-include='js/**' 'tests/**/*.test.js'

# The FIT files and converter output the viewer parity tests compare against.
viewer-fixtures:
	PYTHONPATH=tools:tools/tests $(RUN) python tools/tests/viewer_fixtures.py

viewer-serve:
	cd viewer && python3 -m http.server 8000

# The stats service (service/, docs/STATS_SERVICE.md): Node built ins at run time; Playwright and axe only to test.
SERVICE_COVERAGE = --experimental-test-coverage --test-coverage-lines=100 --test-coverage-branches=100 \
	--test-coverage-functions=100 --test-coverage-include='src/**' --test-coverage-include='public/js/**'
SCREENS_DIR ?= service/screens
SERVICE_DEV_ENV = TENNIS_STATS_SECRET=local-development-secret-not-for-production \
	TENNIS_STATS_MAILER=file TENNIS_STATS_MAIL_DIRECTORY=data/mail

service-setup:
	cd service && npm ci && npx playwright install chromium-headless-shell

test-service:
	cd service && $(NODE) --test $(SERVICE_COVERAGE) 'tests/unit/*.test.js' 'tests/integration/*.test.js'

test-service-e2e:
	cd service && $(NODE) --test --test-concurrency=1 'tests/e2e/*.test.js'

service-fixtures:
	PYTHONPATH=tools:tools/tests $(RUN) python tools/tests/service_fixtures.py

service-serve:
	cd service && $(SERVICE_DEV_ENV) $(NODE) src/main.js

service-screens:
	cd service && $(NODE) tests/e2e/screens.js $(abspath $(SCREENS_DIR))

# Functions whose body passes 12 lines (rule 1 of docs/QUALITY.md), longest first.
function-length:
	$(RUN) python tools/check_function_length.py

# Strict: fails when any function body passes 12 lines.
function-length-gate:
	$(RUN) python tools/check_function_length.py --strict

# The simulator suite needs a running simulator, so it stays a separate step: make sim, then make test.
check: resources-check audit build-shapes lint-tools test-tools test-viewer test-service test-service-e2e function-length-gate
