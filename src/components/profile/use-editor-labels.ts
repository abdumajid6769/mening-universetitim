import {useCmsText} from "./cms-text"
import { useMessages, useLocale } from "next-intl";
import uz from "@/messages/uz.json";
const labels = new Map<string, keyof typeof uz.editor>(
  Object.entries(uz.editor).map(([key, value]) => [value, key as keyof typeof uz.editor]),
);
export function useEditorLabels() {
  const { editor, editorFields } = useMessages();
  const cms=useCmsText()
  const language = useLocale();
  const labelFor = (s: string) => {
    const k = labels.get(s);
    return k ? editor[k] : cms(s);
  };
  const confirmLeave = (dirty: boolean) => !dirty || window.confirm(editor.continue_without_saving_changes_);
  function errorText(error: unknown) {
    const status = (error as { status?: number })?.status;
    if (language === "uz" && error instanceof Error && error.message) return error.message;
    if (status === 429) return editor.too_many_login_attempts_;
    if (status === 401) return editor.check_your_sign_in_details_;
    return status && status < 500
      ? editor.check_the_fields_numbers_and_record_version_
      : editor.connection_failed_try_again_;
  }
  const fieldTitle = (field: string) =>
    field
      .split(".")
      .map((part) =>
        /^\d+$/.test(part) ? String(Number(part) + 1) : (editorFields[part as keyof typeof editorFields] ?? part),
      )
      .join(" · ");
  return { fieldTitle, errorText, editor, labelFor, language, confirmLeave };
}
