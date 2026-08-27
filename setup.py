from setuptools import find_packages, setup


setup(
    name="offer-harvester-skills",
    version="0.1.0",
    description="Standalone-ready Product Skill contracts for Offer Harvester.",
    packages=find_packages("src"),
    package_dir={"": "src"},
    python_requires=">=3.8",
    entry_points={
        "console_scripts": [
            "offer-harvester-skill=offer_harvester_skills.cli:main",
        ]
    },
)
