export async function globImage(glob: Record<string, () => Promise<unknown>>) {
  const pictures: ImageMetadata[] = [];
  const unprocessed = Object.values(glob).map(async (x) => await x());

  for (const x of unprocessed) {
    const pic = (await x) as { default: ImageMetadata };
    pictures.push(pic.default);
  }

  return pictures;
}

export function parseArtworkMeta(src: string) {
  const cleanSrc = decodeURIComponent(src.split("?")[0]);
  const baseName = cleanSrc.split("/").pop() || cleanSrc;
  const dateName = baseName.split(".")[0];
  const pipeIdx = dateName.indexOf("|");
  const dateStr = pipeIdx !== -1 ? dateName.slice(0, pipeIdx) : dateName.substring(0, 10);
  const rawSlug = pipeIdx !== -1 ? dateName.slice(pipeIdx + 1) : dateName.substring(11);
  const year = dateStr.split("-")[2]?.substring(0, 4) || "2020";
  const artworkName = rawSlug.replaceAll("_", " ");
  const id = `${year}/${rawSlug.toLowerCase()}`;

  return {
    artworkName,
    year,
    date: new Date(dateStr),
    id
  };
}
