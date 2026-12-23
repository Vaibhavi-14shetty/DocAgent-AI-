import os
import shutil


BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORGANIZED_DIR = os.path.join(BASE_DIR, "organized_documents")


def organize_document(
    source_path: str,
    category: str,
    document_type: str,
    user_id: str,
) -> str:

    # Create category folder
    category_dir = os.path.join(ORGANIZED_DIR, category)

    os.makedirs(category_dir, exist_ok=True)

    # Create a clean filename
    clean_name = document_type.replace("_", " ").title()

    extension = os.path.splitext(source_path)[1]

    destination = os.path.join(category_dir, f"{clean_name}{extension}")

    # Avoid overwriting an existing file
    counter = 1

    while os.path.exists(destination):
        destination = os.path.join(category_dir, f"{clean_name}_{counter}{extension}")
        counter += 1

    # Copy original document
    shutil.copy2(source_path, destination)

    return destination
