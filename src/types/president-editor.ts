import { documentKinds, kinds, legalStatuses, metricClassifications, sourceTypes, topics } from "./president-water";
import { metricScopes, metricUnits } from "@/lib/president-editor-fields";

export const editorEntities = { reform: "Islohot", document: "Hujjat", metric: "Ko‘rsatkich", source: "Manba" } as const;
export const editorStates = { draft: "Qoralama", reviewed: "Tekshirilgan", published: "Nashrda", archived: "Arxivda" } as const;
export type EditorEntity = keyof typeof editorEntities;
export type EditorState = keyof typeof editorStates;
export type EditorSummary = { key: string; title: string; state: EditorState; revision: number; live: boolean; date?: string; context?: string };
export type EditorRecord = EditorSummary & { data: Record<string, string>; archivable: boolean };
export type ReformChoice = { id: string; title: string; date: string; number?: string; region: string; state: EditorState };
export type SourceDependencies = { items: { entity: "reform" | "document" | "metric"; key: string; title: string; live: boolean }[]; profile: boolean; hasActive: boolean };

type Field = { key: string; label: string; input?: "area" | "date" | "number" | "decimal" | "url" | "topics" | "reform"; options?: [string, string][]; optional?: boolean; help?: string };
const checked: Field = { key: "checkedAt", label: "Tekshirilgan sana", input: "date" };
const source: Field = { key: "sourceUrl", label: "Manba URLi", input: "url" };
export const editorFields: Record<EditorEntity, Field[]> = {
  reform: [
    {key:"body",label:"Batafsil ma’lumot",input:"area",optional:true},
    {key:"work",label:"Amalga oshirilgan ish",input:"area",optional:true},
    {key:"plan",label:"Kelajakdagi reja",input:"area",optional:true},
    {key:"cover",label:"Muqova",optional:true},
    {key:"attachments",label:"Rasmlar va PDF",optional:true},
    { key: "title", label: "Sarlavha" }, { key: "date", label: "Voqea sanasi", input: "date" },
    { key: "kind", label: "Mazmun turi", options: Object.entries(kinds) }, { key: "region", label: "Hudud" },
    { key: "topics", label: "Yo‘nalishlar", input: "topics", options: Object.entries(topics) },
    { key: "tags", label: "Teglar, vergul bilan", optional: true }, { key: "referenceNumber", label: "Qo‘shimcha raqam", optional: true },
    source, { key: "additionalSourceUrls", label: "Qo‘shimcha manbalar", input: "area", optional: true, help: "Har bir HTTPS manzilini yangi qatordan kiriting. Nashr qilishdan oldin bu manbalar nashrda bo‘lishi kerak." },
    checked, { key: "summary", label: "Qisqa izoh", input: "area" }, { key: "issue", label: "Ko‘tarilgan masala", input: "area" },
    { key: "action", label: "Belgilangan chora", input: "area" }, { key: "outcome", label: "Natija haqida ma’lumot", input: "area" },
  ],
  document: [
    { key: "title", label: "Hujjat nomi" }, { key: "number", label: "Hujjat raqami" },
    { key: "kind", label: "Hujjat turi", options: Object.entries(documentKinds) }, { key: "currentUrl", label: "Asl hujjat URLi", input: "url" },
    { key: "legalStatus", label: "Huquqiy holati", options: Object.entries(legalStatuses) }, checked,
    { key: "status", label: "Holatning manbali izohi", input: "area" },
  ],
  metric: [
    { key: "label", label: "Ko‘rsatkich nomi" }, { key: "kind", label: "Ko‘rsatkich turi", options: [["result", "Natija"], ["target", "Maqsad"]] },
    { key: "classification", label: "Ko‘rsatkich tasnifi", options: Object.entries(metricClassifications), optional: true },
    { key: "value", label: "Qiymat", input: "decimal" }, { key: "unit", label: "Birlik", options: metricUnits.map((value) => [value, value]) },
    { key: "share", label: "Ulush, foizda", input: "decimal", optional: true }, { key: "region", label: "Hudud", help: "Voqea bog‘langan bo‘lsa, uning hududini ishlating." },
    { key: "period", label: "Hisobotda yozilgan davr" }, { key: "scope", label: "Davr turi", options: metricScopes.map((value) => [value, value]) },
    { key: "yearFrom", label: "Boshlanish yili", input: "number" }, { key: "yearTo", label: "Tugash yili", input: "number" }, source, checked,
    { key: "periodStart", label: "Davr boshlanish sanasi", input: "date", optional: true }, { key: "periodEnd", label: "Davr tugashi yoki holat sanasi", input: "date", optional: true },
    { key: "reformId", label: "Bog‘langan voqea", input: "reform", optional: true },
    { key: "series", label: "Taqqoslash qatori identifikatori", optional: true, help: "Bir xil ko‘rsatkichning yillik natijalarida bir xil identifikator ishlating. Birlik, hudud, metodologiya va davr turi ham mos bo‘lishi kerak." },
    { key: "methodology", label: "Metodologiya", input: "area" },
  ],
  source: [
    {key:"linkStatus",label:"Havola holati",options:[["ok","Tekshirildi"],["broken","Ishlamaydi"]],optional:true},
    { key: "label", label: "Manba sarlavhasi" }, { key: "name", label: "Tashkilot" },
    { key: "type", label: "Manba turi", options: Object.entries(sourceTypes) },
    { key: "published", label: "E’lon sanasi", input: "date" }, checked,
  ],
};
