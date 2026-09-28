import os
import shutil

from services.document_classifier import classify_document
from services.vector_store import get_collection


def reclassify_all_documents():
    collection = get_collection()

    results = collection.get(include=["documents", "metadatas"])

    ids = results["ids"]
    documents = results["documents"]
    metadatas = results["metadatas"]

    if not ids:
        print("No documents found in ChromaDB.")
        return

    print(f"\nFound {len(ids)} documents.\n")

    base_dir = os.path.dirname(os.path.abspath(__file__))
    organized_dir = os.path.join(base_dir, "organized_documents")

    successful = 0
    failed = 0

    for index, document_id in enumerate(ids):
        metadata = metadatas[index]
        text = documents[index]

        filename = metadata.get("filename", "Unknown")

        print("=" * 60)
        print(f"Processing: {filename}")

        try:
            # ---------------------------------------------
            # CLASSIFY USING THE NEW CLASSIFIER
            # ---------------------------------------------

            classification = classify_document(
                text,
                filename,
            )

            new_category = classification["category"]
            new_document_type = classification["document_type"]

            print(f"New type     : {new_document_type}")
            print(f"New category : {new_category}")
            print(f"Confidence   : {classification['confidence']}")

            # ---------------------------------------------
            # OLD FILE PATH
            # ---------------------------------------------

            old_path = metadata.get("organized_path")

            # ---------------------------------------------
            # CREATE CORRECT CATEGORY DIRECTORY
            # ---------------------------------------------

            category_dir = os.path.join(
                organized_dir,
                new_category,
            )

            os.makedirs(
                category_dir,
                exist_ok=True,
            )

            # ---------------------------------------------
            # KEEP ORIGINAL FILENAME
            # ---------------------------------------------

            new_path = os.path.join(
                category_dir,
                filename,
            )

            # ---------------------------------------------
            # MOVE EXISTING FILE
            # ---------------------------------------------

            if old_path and os.path.exists(old_path):
                # Don't move if already in the correct location
                if os.path.abspath(old_path) != os.path.abspath(new_path):
                    # Avoid overwriting another document
                    if os.path.exists(new_path):
                        name, extension = os.path.splitext(filename)

                        counter = 1

                        while True:
                            candidate = os.path.join(
                                category_dir,
                                f"{name}_{counter}{extension}",
                            )

                            if not os.path.exists(candidate):
                                new_path = candidate
                                break

                            counter += 1

                    shutil.move(
                        old_path,
                        new_path,
                    )

                    print(f"Moved to     : {new_path}")

            else:
                print("Warning: Existing organized file not found.")
                new_path = old_path

            # ---------------------------------------------
            # UPDATE CHROMADB METADATA
            # ---------------------------------------------

            updated_metadata = {
                "filename": filename,
                "document_type": new_document_type,
                "category": new_category,
                "organized_path": new_path or "",
            }

            collection.update(
                ids=[document_id],
                metadatas=[updated_metadata],
            )

            print("ChromaDB     : Updated")

            successful += 1

        except Exception as error:
            failed += 1

            print(f"FAILED: {filename}")

            print(f"Error: {error}")

    print("\n" + "=" * 60)
    print("RECLASSIFICATION COMPLETE")
    print("=" * 60)

    print(f"Successful : {successful}")
    print(f"Failed     : {failed}")
    print(f"Total      : {len(ids)}")


if __name__ == "__main__":
    reclassify_all_documents()
