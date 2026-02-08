import { put } from "@vercel/blob";

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!file) {
    return Response.json({ error: "file required" }, { status: 400 });
  }

  const blob = await put(`sanpo/${Date.now()}.jpg`, file, {
    access: "public",
    contentType: file.type || "image/jpeg",
  });

  return Response.json({ url: blob.url }, { status: 201 });
}
