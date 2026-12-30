import { Client, handle_file } from "@gradio/client";

const SPACE = "yisol/IDM-VTON";
const SPACE_URL = "https://yisol-idm-vton.hf.space";

function decodeDataUrl(value, label) {
  if (typeof value !== "string" || !value.startsWith("data:image/")) {
    throw new Error(`${label} không đúng định dạng ảnh.`);
  }
  const match = value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error(`${label} phải là ảnh base64 hợp lệ.`);
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
    throw new Error(`${label} vượt quá giới hạn 5 MB.`);
  }
  return new Blob([buffer], { type: match[1] });
}

async function outputToDataUrl(output) {
  const item = Array.isArray(output) ? output[0] : output;
  if (!item) throw new Error("AI không trả về ảnh kết quả.");
  if (typeof item === "string" && item.startsWith("data:image/")) return item;
  let url = typeof item === "string" ? item : (item.url || item.path || item.name);
  if (!url) throw new Error("Không đọc được ảnh kết quả từ AI.");
  if (url.startsWith("/")) url = SPACE_URL + url;
  if (!/^https?:\/\//i.test(url)) url = `${SPACE_URL}/file=${encodeURIComponent(url)}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Không tải được ảnh AI trả về.");
  const blob = await response.blob();
  const type = blob.type && blob.type.startsWith("image/") ? blob.type : "image/png";
  const buffer = Buffer.from(await blob.arrayBuffer());
  return `data:${type};base64,${buffer.toString("base64")}`;
}

export const config = { api: { bodyParser: { sizeLimit: "12mb" } } };

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Chỉ hỗ trợ POST." });

  const token = process.env.HF_TOKEN;
  if (!token) return res.status(503).json({
    error: "Backend chưa có HF_TOKEN. Thêm Hugging Face token (quyền Read) trong Vercel → Settings → Environment Variables."
  });

  try {
    const { bodyImage, garments } = req.body || {};
    if (!Array.isArray(garments) || garments.length < 1 || garments.length > 3) {
      return res.status(400).json({ error: "Chọn từ 1 đến 3 món đồ cho mỗi lượt thử." });
    }
    let person = decodeDataUrl(bodyImage, "Ảnh Body Model");
    const client = await Client.connect(SPACE, { token });

    // IDM-VTON accepts one garment per inference. For multi-piece outfits,
    // apply each garment in sequence; the result is experimental and may drift.
    for (const garment of garments) {
      const garmentBlob = decodeDataUrl(garment.image, `Ảnh ${garment.name || "quần áo"}`);
      const description = `${garment.category || "clothing"}: ${garment.name || "garment"}`;
      const result = await client.predict("/tryon", [
        { background: handle_file(person), layers: [], composite: null },
        handle_file(garmentBlob),
        description,
        true,
        false,
        25,
        42
      ]);
      const generated = result?.data?.[0];
      if (!generated) throw new Error("Mô hình không trả về ảnh. Thử lại sau nhé.");
      const generatedUrl = await outputToDataUrl(generated);
      person = decodeDataUrl(generatedUrl, "Ảnh AI vừa tạo");
    }
    // `person` is the final generated image Blob; serialize it for the browser.
    const finalBuffer = Buffer.from(await person.arrayBuffer());
    return res.status(200).json({ image: `data:${person.type || "image/png"};base64,${finalBuffer.toString("base64")}` });
  } catch (error) {
    console.error("Kitty VTON error:", error);
    const message = String(error?.message || error);
    return res.status(502).json({
      error: message.includes("quota") || message.includes("ZeroGPU")
        ? "Hugging Face đang hết lượt GPU miễn phí hoặc đang quá tải. Em thử lại sau nhé."
        : `AI chưa tạo được ảnh: ${message.slice(0, 240)}`
    });
  }
}
