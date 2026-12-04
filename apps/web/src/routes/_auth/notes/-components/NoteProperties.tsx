import { PROPERTY_TYPE_UI } from "@/lib/note-property-ui";
import {
    addProperty,
    createProperty,
    PROPERTY_LIMITS,
    uniquePropertyName,
    type NoteProperty,
} from "@sync-notes/shared";
import { useNoteProperties, type SaveNote } from "../-hooks/useNoteProperties";
import { AddPropertyMenu } from "./AddPropertyMenu";
import { PropertyRow } from "./PropertyRow";

type NotePropertiesProps = {
    noteId: string;
    createdAt: string;
    properties: NoteProperty[];
    save: SaveNote;
};

/** Mount with `key={noteId}`: rows hold local drafts that must reset per note. */
export function NoteProperties({
    noteId,
    createdAt,
    properties,
    save,
}: NotePropertiesProps) {
    const { edit } = useNoteProperties(noteId, save);

    return (
        <section
            aria-label="Properties"
            className="flex shrink-0 flex-col gap-0.5 px-8"
        >
            {properties.map((property, index) => (
                <PropertyRow
                    key={property.id}
                    property={property}
                    properties={properties}
                    index={index}
                    createdAt={createdAt}
                    edit={edit}
                />
            ))}
            <AddPropertyMenu
                disabled={properties.length >= PROPERTY_LIMITS.propertiesPerNote}
                onAdd={(type) =>
                    edit(
                        (ps) =>
                            addProperty(
                                ps,
                                createProperty(
                                    crypto.randomUUID(),
                                    uniquePropertyName(
                                        ps,
                                        PROPERTY_TYPE_UI[type].label,
                                    ),
                                    type,
                                ),
                            ),
                        "immediate",
                    )
                }
            />
        </section>
    );
}
