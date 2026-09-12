import json
import os


CATEGORY_FILE = "data/categories.json"


def _ensure_category_file():
    os.makedirs("data", exist_ok=True)

    if not os.path.exists(CATEGORY_FILE):
        with open(CATEGORY_FILE, "w", encoding="utf-8") as file:
            json.dump([], file)


def get_custom_categories():
    _ensure_category_file()

    with open(CATEGORY_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def create_custom_category(category_name: str):
    _ensure_category_file()

    categories = get_custom_categories()

    category_name = category_name.strip()

    if not category_name:
        raise ValueError("Category name cannot be empty")

    if any(category.lower() == category_name.lower() for category in categories):
        raise ValueError("Category already exists")

    categories.append(category_name)

    with open(CATEGORY_FILE, "w", encoding="utf-8") as file:
        json.dump(categories, file, indent=2)

    return category_name
