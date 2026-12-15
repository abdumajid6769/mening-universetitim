export const topics = {
  saving: "Suvni tejash va zamonaviy sug‘orish",
  irrigation: "Irrigatsiya va melioratsiya",
  drinking: "Ichimlik suvi va oqova suv tizimlari",
  management: "Boshqaruv, suv hisobi va raqamlashtirish",
  aral: "Orolbo‘yi va ekologiya",
  cooperation: "Xalqaro hamkorlik va transchegaraviy suv masalalari",
} as const;

export const kinds = {
  document: "Qabul qilingan hujjat",
  initiative: "Tashabbus",
  target: "Maqsad",
  result: "E’lon qilingan natija",
} as const;

type Topic = keyof typeof topics;
export const documentKinds = { decree: "Farmon", decision: "Qaror", law: "Qonun" } as const;
export const legalStatuses = { unmarked: "Bekor qilingan deb belgilanmagan", active: "Amaldaligi tekshirilgan", repealed: "Kuchini yo‘qotgan" } as const;
export const sourceTypes = { law: "Huquqiy hujjat", report: "Hisobot", announcement: "Rasmiy axborot", biography: "Tarjimayi hol" } as const;
export const metricClassifications = { result: "E’lon qilingan natija", target: "Kelajak maqsadi", plan: "Dastur yoki loyiha rejasi", reporting: "Hisobot davri ko‘rsatkichi" } as const;
export type Source = { name: string; url: string; published: string | null; verification: "verified"; checkedAt?: string; type?: keyof typeof sourceTypes };
export type Document = { title: string; number: string; status: string; currentUrl: string; kind?: keyof typeof documentKinds; legalStatus?: keyof typeof legalStatuses; checkedAt?: string };
export type Metric = {
  id: string;
  value: number;
  unit: string;
  share?: number;
  label: string;
  period: string;
  classification?: keyof typeof metricClassifications;
  scope: "Yillik natija" | "Yillik reja" | "Jami qamrov" | "Qisman davr" | "Ko‘p yillik reja";
  checkedAt?: string;
  yearFrom?: number;
  yearTo?: number;
  periodStart?: string;
  periodEnd?: string;
  methodology?: string;
  series?: string;
  source?: Source;
  region?: string;
};

export type Reform = {
  id: string;
  date: string;
  title: string;
  summary: string;
  topics: Topic[];
  region: string;
  tags: string[];
  kind: keyof typeof kinds;
  publishedFiles?:{id:string;title:string;uz:string;ru:string;en:string;mime:string}[];files?:{id:string;alt:string;title:string;mime:string}[];cover?:string; attachments?:string; supplement?:{url:string;title:string;number:string};
  details: { body?:string;work?:string;plan?:string; issue: string; action: string; outcome: string };
  source: Source;
  additionalSources?: SourceRecord[];
  document?: Document;
  referenceNumber?: string;
  metric?: Metric;
  checkedAt?: string;
};

export type Coverage = { from: number; to: number; through: string; checked: string; updated: string };

export type Biography = {
  fullName: string;
  water?:string; intro: string;
  birthplace: string;
  birthDate: string;
  education: string;
  specialty: string;
  source: Source;
  career: { period: string; text: string }[];
  presidency: { date: string; text: string; source?: Source }[];
};

export type PresidentProfile = { biography: Biography; coverage: Coverage };
export type DocumentRecord = Pick<Reform, "id" | "date" | "summary" | "source"> & { document: Document };
export type MetricRecord = Pick<Reform, "source" | "region"> & { metric: Metric; kind: "result" | "target" };
export type SourceRecord = Source & { label: string };
export type WaterOverview = PresidentProfile & { documents: DocumentRecord[]; metrics: MetricRecord[]; sources: SourceRecord[] };

export type ReformSummary = Omit<Reform, "details" | "metric" | "document" | "additionalSources"> & { documentNumber?: string };
export type PageResult<T> = { items: T[]; total: number; page: number; pageSize: number };
export type ReformPage = PageResult<ReformSummary> & { hasYear: boolean };
export type Catalog = { regionIds:Record<string,string>; periodIds:Record<string,string>; organizationIds:Record<string,string>; years: { year: number; count: number }[]; regions: string[]; organizations: string[]; periods: string[]; metricYears: number[]; documentCounts: Record<keyof typeof documentKinds, number> };
export type SourceLinks = { metrics: MetricRecord[]; reforms: Pick<Reform, "id" | "title" | "date">[]; documents: DocumentRecord[] };
export type MetricSeries = { key: string; label: string; unit: string; region: string; points: { year: number; value: number }[] };

