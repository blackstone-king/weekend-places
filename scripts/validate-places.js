const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "places.json");
const FETCH_TIMEOUT_MS = 10000;

function fail(list, place, index, message) {
  list.push(`#${index} [${place.region ?? "?"}/${place.name ?? "?"}] ${message}`);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

async function checkImage(place, errors, index) {
  const image = place.image;

  if (!isNonEmptyString(image)) {
    fail(errors, place, index, 'image 필드가 없거나 비어 있습니다.');
    return;
  }

  if (/^https?:\/\//i.test(image)) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      let res;
      try {
        res = await fetch(image, { method: "GET", signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }

      if (!res.ok) {
        fail(
          errors,
          place,
          index,
          `image URL이 열리지 않습니다 (HTTP ${res.status}). 열리지 않는 이미지는 images/ 폴더의 SVG 임시 그림으로 교체해 주세요: ${image}`
        );
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        fail(
          errors,
          place,
          index,
          `image URL이 이미지가 아닙니다 (content-type: ${contentType || "알 수 없음"}). 열리지 않는 이미지는 images/ 폴더의 SVG 임시 그림으로 교체해 주세요: ${image}`
        );
      }
    } catch (err) {
      fail(
        errors,
        place,
        index,
        `image URL 요청이 실패했습니다 (${err.message}). 열리지 않는 이미지는 images/ 폴더의 SVG 임시 그림으로 교체해 주세요: ${image}`
      );
    }
    return;
  }

  // Treat as a local/relative path (e.g. images/xxx.svg)
  const localPath = path.join(ROOT, image);
  if (!fs.existsSync(localPath)) {
    fail(errors, place, index, `로컬 image 경로를 찾을 수 없습니다: ${image}`);
    return;
  }

  const allowedExt = [".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif"];
  const ext = path.extname(image).toLowerCase();
  if (!allowedExt.includes(ext)) {
    fail(errors, place, index, `image 경로의 확장자가 이미지 형식이 아닙니다: ${image}`);
  }
}

async function main() {
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const data = JSON.parse(raw);
  const errors = [];

  if (!Array.isArray(data.places) || data.places.length === 0) {
    console.error("data/places.json의 places 배열이 비어 있거나 없습니다.");
    process.exit(1);
  }

  for (let i = 0; i < data.places.length; i++) {
    const place = data.places[i];

    if (!isNonEmptyString(place.region)) {
      fail(errors, place, i, "region 값이 없습니다.");
    }
    if (!isNonEmptyString(place.name)) {
      fail(errors, place, i, "name 값이 없습니다.");
    }
    if (!isNonEmptyString(place.desc)) {
      fail(errors, place, i, "desc 값이 없습니다.");
    }
    if (typeof place.indoor !== "boolean") {
      fail(errors, place, i, `indoor 값이 true/false boolean이 아닙니다 (현재: ${JSON.stringify(place.indoor)}).`);
    }
  }

  await Promise.all(data.places.map((place, i) => checkImage(place, errors, i)));

  if (errors.length > 0) {
    console.error(`\n❌ 데이터 검증 실패: ${errors.length}건\n`);
    errors.forEach((e) => console.error(" - " + e));
    process.exit(1);
  }

  console.log(`✅ 데이터 검증 통과: 장소 ${data.places.length}개 모두 정상입니다.`);
}

main().catch((err) => {
  console.error("검증 스크립트 실행 중 오류:", err);
  process.exit(1);
});
