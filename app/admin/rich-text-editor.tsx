"use client";

import SunEditor, { type SunEditorOptions } from "@suneditor/suneditor-react";
import { useId, useState } from "react";
import { postContentFromHtml, postEditorHtml } from "@/app/post-content";
import "suneditor/css/editor";
import "suneditor/css/contents";
import styles from "./rich-text-editor.module.css";

const editorOptions = (se: typeof import("suneditor")): SunEditorOptions => ({
  plugins: [
    se.plugins.blockStyle,
    se.plugins.fontSize,
    se.plugins.fontColor,
    se.plugins.backgroundColor,
    se.plugins.align,
    se.plugins.list,
  ],
  buttonList: [
    ["undo", "redo"],
    ["blockStyle", "fontSize"],
    ["bold", "italic", "underline", "strike"],
    ["fontColor", "backgroundColor", "removeFormat"],
    ["align", "list"],
  ],
  blockStyle: { items: ["p", "h2", "h3"] },
  lang: {
    ...se.langs.en,
    code: "vi",
    align: "Căn lề",
    alignCenter: "Căn giữa",
    alignJustify: "Căn đều",
    alignLeft: "Căn trái",
    alignRight: "Căn phải",
    backgroundColor: "Màu nền chữ",
    bold: "In đậm",
    bulletedList: "Danh sách dấu đầu dòng",
    fontColor: "Màu chữ",
    fontSize: "Cỡ chữ",
    formats: "Kiểu đoạn",
    italic: "In nghiêng",
    list: "Danh sách",
    numberedList: "Danh sách đánh số",
    redo: "Làm lại",
    removeFormat: "Xóa định dạng",
    strike: "Gạch ngang",
    tag_h: "Tiêu đề",
    tag_p: "Đoạn văn",
    underline: "Gạch chân",
    undo: "Hoàn tác",
  },
  statusbar: false,
});

export default function RichTextEditor({
  label,
  placeholder,
  required = false,
  minHeight = "16rem",
  initialContent,
  disabled,
  onChange,
}: {
  label: string;
  placeholder: string;
  required?: boolean;
  minHeight?: string;
  initialContent: string;
  disabled: boolean;
  onChange: (content: string) => void;
}) {
  const labelId = useId();
  const [html, setHtml] = useState(() => postEditorHtml(initialContent));

  return (
    <div className={styles.richTextField}>
      <span id={labelId}>{label}</span>
      <SunEditor
        className={styles.richTextEditor}
        disabled={disabled}
        options={(se) => ({
          ...editorOptions(se),
          editableFrameAttributes: {
            "aria-labelledby": labelId,
            "aria-multiline": "true",
            "aria-required": String(required),
            role: "textbox",
            spellcheck: "true",
          },
          minHeight,
          placeholder,
        })}
        value={html}
        onChange={(value) => {
          setHtml(value);
          onChange(postContentFromHtml(value));
        }}
      />
    </div>
  );
}
