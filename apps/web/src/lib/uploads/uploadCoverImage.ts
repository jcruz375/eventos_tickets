const API_BASE_URL: string = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface IPresignUploadResponse {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  expiresAt: string;
}

export async function uploadCoverImage(file: File): Promise<{ key: string; publicUrl: string }> {
  const presignResponse = await fetch(`${API_BASE_URL}/uploads/presign`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      sizeBytes: file.size,
    }),
  });

  if (!presignResponse.ok) {
    const errBody = (await presignResponse.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message ?? 'Não foi possível gerar URL de upload para a capa.');
  }

  const presign = (await presignResponse.json()) as IPresignUploadResponse;

  const putResponse = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });

  if (!putResponse.ok) {
    throw new Error('Falha ao enviar a imagem para o armazenamento.');
  }

  return { key: presign.key, publicUrl: presign.publicUrl };
}
