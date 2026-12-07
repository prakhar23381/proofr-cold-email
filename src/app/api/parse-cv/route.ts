import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { extractProfile } from "@/lib/cv/extract";

const MAX_BYTES = 5 * 1024 * 1024;

/** POST multipart (file=PDF) or JSON { text } -> ProfileFacts. The CV is parsed in memory and never stored. */
export async function POST(req: Request) {
  try {
    let text = "";
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      if (file.size > MAX_BYTES) return NextResponse.json({ error: "PDF is larger than 5 MB" }, { status: 413 });
      const buf = new Uint8Array(await file.arrayBuffer());
      const pdf = await getDocumentProxy(buf);
      text = (await extractText(pdf, { mergePages: true })).text;
    } else {
      const json = await req.json();
      text = String(json.text ?? "");
    }
    if (text.trim().length < 50) return NextResponse.json({ error: "Could not read enough text from this CV. Try pasting it instead." }, { status: 422 });
    return NextResponse.json({ profile: extractProfile(text), chars: text.length });
  } catch (e) {
    return NextResponse.json({ error: `Could not parse CV: ${(e as Error).message}` }, { status: 400 });
  }
}
