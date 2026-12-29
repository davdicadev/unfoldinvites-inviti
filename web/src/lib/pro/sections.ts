import { getTemplate, sectionCatalog, localizeSchema, type InvitationContent } from "@unfold/templates";
import { previewAnchor } from "@/lib/editor/preview-anchor";

/** Sezioni mostrate nell'invito: `ref` è l'id nella pagina, `label` il nome per chi legge i commenti. */
export function shownSections(templateId: string, content: InvitationContent, locale: string): Array<{ ref: string; label: string }> {
  const template = getTemplate(templateId);
  if (!template) return [];
  const names = new Map(sectionCatalog(localizeSchema(template.schema, locale)).map((s) => [s.type, s.label]));
  return (content.sections ?? []).flatMap((s, i) => {
    const ref = previewAnchor(content.sections, i);
    if (!ref) return [];
    const n = /-(\d+)$/.exec(ref);
    const name = names.get(s.type) ?? s.type;
    return [{ ref, label: !s.id && n ? `${name} ${n[1]}` : name }];
  });
}
