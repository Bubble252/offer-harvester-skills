PYTHON ?= python3

.PHONY: verify skills-check export-plan

verify: skills-check export-plan
	$(PYTHON) -m compileall -q tools
	git diff --check

skills-check:
	$(PYTHON) tools/check_product_skill_standalone_ready.py

export-plan:
	$(PYTHON) tools/plan_product_skill_export.py --all
