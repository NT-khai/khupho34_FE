"use client";

import SunEditor, { type SunEditorProps } from "@suneditor/suneditor-react";
import { useState } from "react";
import { postContentFromHtml, postEditorHtml } from "@/app/post-content";
import "suneditor/css/editor";
import "suneditor/css/contents";
import styles from "./posts.module.css";

const options: SunEditorProps["options"] = (se) => ({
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
  pluginOptions: { blockStyle: { items: ["p", "h2", "h3"] } },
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
  editableFrameAttributes: {
    "aria-labelledby": "post-body-label",
    "aria-multiline": "true",
    "aria-required": "true",
    role: "textbox",
    spellcheck: "true",
  },
  minHeight: "16rem",
  placeholder: "Nhập nội dung bài viết",
  statusbar: false,
});

export default function PostRichTextEditor({
  initialContent,
  disabled,
  onChange,
}: {
  initialContent: string;
  disabled: boolean;
  onChange: (content: string) => void;
}) {
  const [html, setHtml] = useState(() => postEditorHtml(initialContent));

  return (
    <div className={styles.richTextField}>
      <span id="post-body-label">Nội dung bài viết</span>
      <SunEditor
        className={styles.richTextEditor}
        disabled={disabled}
        options={options}
        value={html}
        onChange={(value) => {
          setHtml(value);
          onChange(postContentFromHtml(value));
        }}
      />
    </div>
  );
}
