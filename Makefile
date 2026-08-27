PYTHON ?= python3

.PHONY: verify skills-check export-plan test

verify: skills-check export-plan test
	$(PYTHON) -m compileall -q tools src tests
	git diff --check

test:
	PYTHONPATH=src $(PYTHON) -m unittest discover -s tests

skills-check:
	$(PYTHON) tools/check_product_skill_standalone_ready.py

export-plan:
	$(PYTHON) tools/plan_product_skill_export.py --all
