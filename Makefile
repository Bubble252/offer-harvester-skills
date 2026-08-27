PYTHON ?= python3

.PHONY: verify skills-check export-plan test js-test js-check web-build extension-check

verify: skills-check export-plan test js-check js-test web-build extension-check
	$(PYTHON) -m compileall -q tools src tests
	git diff --check

test:
	PYTHONPATH=src $(PYTHON) -m unittest discover -s tests

js-check:
	npm --prefix packages/sdk-js run check

js-test:
	npm --prefix packages/sdk-js test

web-build:
	npm --prefix apps/web run build

extension-check:
	npm --prefix apps/browser-extension run check

skills-check:
	$(PYTHON) tools/check_product_skill_standalone_ready.py

export-plan:
	$(PYTHON) tools/plan_product_skill_export.py --all
