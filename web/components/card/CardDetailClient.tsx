"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { CardNews, CardSlide } from "@/types";
import { T } from "@/lib/theme";
import {
  BackIcon,
  CheckIcon,
  EditIcon,
  SendIcon,
  DownloadIcon,
  TrashIcon,
} from "@/components/icons";
import { DeleteCardDialog } from "@/components/card/DeleteCardDialog";
import {
  updateSlide,
  requestRevision,
  fetchSlides,
} from "@/lib/actions/slides";
import { getTemplate } from "@/components/templates/registry";
import type { DesignConfig, SlideProps } from "@/components/templates/types";

export function CardDetailClient({
  card,
  initialSlides,
  templateSlug,
  designConfig,
}: {
  card: CardNews;
  initialSlides: CardSlide[];
  templateSlug: string;
  designConfig: DesignConfig;
}) {
  const template = getTemplate(templateSlug);
  const hasLastSlide = !!(template as { LastSlide?: unknown }).LastSlide;
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [slides, setSlides] = useState<CardSlide[]>(initialSlides);
  const [saving, setSaving] = useState(false);
  const [exportingCurrent, setExportingCurrent] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
  const [generatingImages, setGeneratingImages] = useState(false);
  const [imageGenError, setImageGenError] = useState<string | null>(null);
  const imageGenTriggered = useRef(false);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const previewInnerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.5);

  // 이미지가 없는 슬라이드가 있으면 자동으로 NanoBanana 이미지 생성 시작
  const hasSlideWithoutImage = slides.some((s) => !s.image_url);

  const triggerImageGeneration = useCallback(async () => {
    if (imageGenTriggered.current || !hasSlideWithoutImage) return;
    imageGenTriggered.current = true;
    setGeneratingImages(true);
    setImageGenError(null);

    try {
      const res = await fetch("/api/generate-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ card_news_id: card.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImageGenError(data.error ?? "이미지 생성 실패");
      } else if (data.failed > 0) {
        // 크레딧 부족 등 구체적 에러 메시지가 있으면 표시
        const detail = data.errorDetail;
        if (detail?.includes("402") || detail?.includes("Credits insufficient")) {
          setImageGenError("이미지 생성 크레딧이 부족합니다. Kie.ai에서 충전해주세요.");
        } else if (detail) {
          setImageGenError(`이미지 생성 실패: ${detail}`);
        } else {
          setImageGenError(`${data.succeeded}장 성공, ${data.failed}장 실패`);
        }
      }
    } catch {
      setImageGenError("이미지 생성 요청 실패");
    } finally {
      setGeneratingImages(false);
    }
  }, [card.id, hasSlideWithoutImage]);

  // 이미지 생성 자동 트리거
  useEffect(() => {
    triggerImageGeneration();
  }, [triggerImageGeneration]);

  // 이미지 생성 중 슬라이드 업데이트 폴링 (최대 5분)
  useEffect(() => {
    if (!generatingImages) return;

    const MAX_POLL_DURATION_MS = 5 * 60 * 1000;
    const startTime = Date.now();

    const interval = setInterval(async () => {
      // 최대 폴링 시간 초과 시 중단
      if (Date.now() - startTime > MAX_POLL_DURATION_MS) {
        clearInterval(interval);
        setGeneratingImages(false);
        return;
      }

      try {
        const freshSlides = await fetchSlides(card.id);
        if (freshSlides) {
          setSlides(freshSlides);
          const allHaveImages = freshSlides.every((s) => !!s.image_url);
          if (allHaveImages) {
            setGeneratingImages(false);
          }
        }
      } catch (err) {
        console.error("[이미지 폴링] 슬라이드 조회 실패:", err);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [generatingImages, card.id]);

  // 프리뷰 ↔ 다운로드 1:1 매칭을 위해 스케일 계산
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const update = () => setPreviewScale(el.clientWidth / 1080);
    update();
    const observer = new ResizeObserver(() => update());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activeSlide = slides[activeIndex];

  const handleSelectSlide = (i: number) => {
    setActiveIndex(i);
  };

  const updateLocalSlide = (field: keyof CardSlide, value: unknown) => {
    setSlides((prev) =>
      prev.map((s, i) => (i === activeIndex ? { ...s, [field]: value } : s))
    );
  };

  const handleFinishEditing = async () => {
    setSaving(true);
    let failCount = 0;
    try {
      for (const slide of slides) {
        const result = await updateSlide(slide.id, card.id, {
          heading: slide.heading,
          body: slide.body,
          text_color: slide.text_color,
          font_size_heading: slide.font_size_heading,
          font_size_body: slide.font_size_body,
          image_url: slide.image_url,
          category_tag: slide.category_tag,
        });
        if (!result.success) {
          failCount++;
          console.error("[편집 저장] 슬라이드 저장 실패:", result.error);
        }
      }
      if (failCount > 0) {
        setExportError(`${failCount}개 슬라이드 저장에 실패했습니다. 다시 시도해주세요.`);
      } else {
        setEditing(false);
      }
    } catch (err) {
      console.error("[편집 저장] 예기치 않은 오류:", err);
      setExportError("저장 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleRevisionSubmit = async () => {
    if (!revisionNote.trim()) return;
    setSaving(true);
    try {
      const slideLabel =
        activeSlide?.slide_type === "cover"
          ? "표지"
          : activeIndex === slides.length - 1 && hasLastSlide
            ? "마무리"
            : `슬라이드 ${activeIndex}`;
      const formattedNote = `[${slideLabel}] ${revisionNote.trim()}`;
      const result = await requestRevision(card.id, formattedNote);
      if (result.success) {
        setRevisionDialogOpen(false);
        setRevisionNote("");
        router.push("/dashboard");
      } else {
        setExportError(result.error ?? "수정 요청에 실패했습니다.");
      }
    } catch (err) {
      console.error("[수정 요청] 예기치 않은 오류:", err);
    } finally {
      setSaving(false);
    }
  };

  /**
   * 슬라이드 DOM 요소를 1080×1350 PNG data URL로 캡처한다.
   *
   * iframe 대신 메인 문서의 숨겨진 컨테이너를 사용해 크로스-도큐먼트
   * 호환성 문제를 피한다. 외부 backgroundImage URL은 먼저 data URL로 변환해
   * CORS 오류를 방지한다.
   */
  const captureElementToDataUrl = async (
    sourceElement: HTMLElement,
    toPng: typeof import("html-to-image").toPng
  ): Promise<string> => {
    // 메인 문서의 화면 밖 컨테이너에 클론 삽입 (iframe 크로스-도큐먼트 문제 방지)
    const container = document.createElement("div");
    container.style.cssText =
      "position:fixed;left:-9999px;top:0;width:1080px;height:1350px;overflow:hidden;pointer-events:none;";
    document.body.appendChild(container);

    try {
      // 실제 프리뷰 DOM을 그대로 클론
      const clone = sourceElement.cloneNode(true) as HTMLElement;
      clone.style.transform = "none";
      clone.style.width = "1080px";
      clone.style.height = "1350px";
      container.appendChild(clone);

      // CSS backgroundImage URL → data URL 변환 (캔버스 오염 방지)
      // resp.ok를 확인해 에러 응답 본문(JSON/HTML)이 이미지로 잘못 저장되는 것을 막는다
      const allElements = clone.querySelectorAll("*") as NodeListOf<HTMLElement>;
      await Promise.all(
        Array.from(allElements)
          .filter((el) => {
            const bg = el.style.backgroundImage;
            return bg && bg.includes("url(") && !bg.includes("data:") && !bg.includes("gradient");
          })
          .map(async (el) => {
            const match = el.style.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
            if (!match?.[1]) return;
            try {
              const resp = await fetch(match[1], { mode: "cors" });
              if (!resp.ok) return; // 에러 응답(JSON/HTML)을 이미지로 저장하지 않음
              const blob = await resp.blob();
              if (!blob.type.startsWith("image/")) return; // 이미지 외 콘텐츠 무시
              const dataUrl = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(blob);
              });
              el.style.backgroundImage = `url(${dataUrl})`;
            } catch {
              // CORS 실패 시 원본 URL 유지
            }
          })
      );

      // <img> 요소에 crossorigin 설정 후 CORS로 다시 로드
      const images = clone.querySelectorAll("img");
      images.forEach((img) => {
        const src = img.src;
        img.crossOrigin = "anonymous";
        img.src = "";
        img.src = src;
      });

      // <img> 로드 대기
      await Promise.all(
        Array.from(images).map(
          (img) =>
            new Promise<void>((res) => {
              if (img.complete) res();
              else {
                img.onload = () => res();
                img.onerror = () => res();
              }
            })
        )
      );

      // 폰트 로드 대기
      if (document.fonts) await document.fonts.ready;

      // html-to-image의 toPng는 브라우저 네이티브 SVG foreignObject 렌더링을 사용해
      // Tailwind CSS v4의 lab() 등 최신 CSS 색상 함수도 정상 지원한다.
      const dataUrl = await toPng(clone, {
        width: 1080,
        height: 1350,
        pixelRatio: 1,
      });

      // 빈 결과 검증
      if (!dataUrl || dataUrl === "data:,") {
        throw new Error("캡처 결과가 비어있습니다. 슬라이드를 다시 시도해주세요.");
      }

      return dataUrl;
    } finally {
      document.body.removeChild(container);
    }
  };

  /** 파일명에서 특수문자 제거 (ASCII-safe) */
  const safeName = (name: string) =>
    name.replace(/[^a-zA-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ _-]/g, "").trim() || "slide";

  /** data URL → Blob 변환 (MIME 타입 보존) */
  const dataUrlToBlob = (dataUrl: string): Blob => {
    const [header, base64] = dataUrl.split(",");
    const mime = header.match(/:(.*?);/)?.[1] || "image/png";
    const bstr = atob(base64);
    const u8arr = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) {
      u8arr[i] = bstr.charCodeAt(i);
    }
    return new Blob([u8arr], { type: mime });
  };

  /** Blob을 파일로 다운로드 (DOM에 <a> 추가 → 클릭 → 제거) */
  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 3000);
  };

  const handleExport = async () => {
    const innerDiv = previewInnerRef.current;
    if (!innerDiv || !activeSlide) return;
    setExportingCurrent(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await captureElementToDataUrl(innerDiv, toPng);
      const blob = dataUrlToBlob(dataUrl);
      downloadBlob(blob, `${safeName(card.title)}-slide${activeSlide.slide_index + 1}.png`);
    } catch (err) {
      console.error("Export failed:", err);
      setExportError("슬라이드 저장에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setExportingCurrent(false);
    }
  };

  const handleExportAll = async () => {
    setExportingAll(true);
    try {
      const [{ toPng }, JSZip] = await Promise.all([
        import("html-to-image"),
        import("jszip").then((m) => m.default),
      ]);
      const zip = new JSZip();
      const originalIndex = activeIndex;
      const title = safeName(card.title);

      for (let i = 0; i < slides.length; i++) {
        // 각 슬라이드로 전환 후 렌더링 대기
        flushSync(() => setActiveIndex(i));
        await new Promise<void>((res) =>
          requestAnimationFrame(() => requestAnimationFrame(() => res()))
        );

        // 프리뷰 이미지 로드 대기
        const innerDiv = previewInnerRef.current;
        if (!innerDiv) continue;
        const imgs = innerDiv.querySelectorAll("img");
        await Promise.all(
          Array.from(imgs).map(
            (img) =>
              new Promise<void>((res) => {
                if (img.complete) return res();
                img.onload = () => res();
                img.onerror = () => res();
              })
          )
        );

        const dataUrl = await captureElementToDataUrl(innerDiv, toPng);
        const base64 = dataUrl.split(",")[1];
        zip.file(`${title}-slide${i + 1}.png`, base64, { base64: true });
      }

      // 원래 슬라이드로 복원
      setActiveIndex(originalIndex);

      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob(blob, `${title}.zip`);
    } catch (err) {
      console.error("Export all failed:", err);
      setExportError("전체 슬라이드 저장에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setExportingAll(false);
    }
  };

  const btnBase: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "7px 14px",
    borderRadius: 10,
    border: `1px solid ${T.border}`,
    background: T.white,
    color: T.text,
    fontSize: 13,
    fontWeight: 600,
    cursor: saving ? "not-allowed" : "pointer",
    boxShadow: T.shadow,
    fontFamily: "inherit",
  };

  return (
    <div
      style={{
        flex: 1,
        padding: "24px 32px",
        overflowY: "auto",
        background: T.bg,
      }}
    >
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            marginBottom: 24,
          }}
        >
          <div
            onClick={() => router.back()}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: T.white,
              boxShadow: T.shadow,
              color: T.sub,
              cursor: "pointer",
            }}
          >
            <BackIcon />
          </div>
          <div style={{ flex: 1 }}>
            <h1
              style={{
                fontSize: 20,
                fontWeight: 800,
                color: T.text,
                margin: 0,
              }}
            >
              {card.title}
            </h1>
            <p style={{ fontSize: 13, color: T.dim, margin: "3px 0 0" }}>
              {slides.length}장 · 자동 생성
            </p>
            {card.source_urls && card.source_urls.length > 0 && (
              <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                {card.source_urls.map((url, i) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: 11,
                      color: T.accent,
                      textDecoration: "none",
                      background: T.accentBg,
                      padding: "2px 8px",
                      borderRadius: 6,
                      maxWidth: 240,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      display: "inline-block",
                    }}
                    title={url}
                  >
                    {(() => {
                      try {
                        return new URL(url).hostname.replace("www.", "");
                      } catch {
                        return url;
                      }
                    })()}
                  </a>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={editing ? handleFinishEditing : () => setEditing(true)}
            disabled={saving}
            style={btnBase}
          >
            {editing ? (
              <>
                <CheckIcon /> {saving ? "저장 중..." : "편집 완료"}
              </>
            ) : (
              <>
                <EditIcon /> 편집하기
              </>
            )}
          </button>
        </div>

        {/* Main content */}
        <div style={{ display: "flex", gap: 20 }}>
          {/* Slide preview */}
          <div style={{ flex: 1, minWidth: 0, maxWidth: "calc((100vh - 260px) * 0.8)" }}>
            {activeSlide && (
              <div
                ref={previewContainerRef}
                style={{
                  aspectRatio: "4/5",
                  borderRadius: T.radiusL,
                  overflow: "hidden",
                  boxShadow: T.shadowM,
                  position: "relative",
                }}
              >
                <div
                  ref={previewInnerRef}
                  style={{
                    width: 1080,
                    height: 1350,
                    transformOrigin: "top left",
                    transform: `scale(${previewScale})`,
                  }}
                >
                  {(() => {
                    const slideProps: SlideProps = {
                      slide: activeSlide,
                      editing,
                      onUpdate: updateLocalSlide,
                      totalSlides: slides.length,
                      slideIndex: activeIndex,
                      designConfig,
                    };
                    const LastSlideComp = (
                      template as { LastSlide?: React.ComponentType<SlideProps> }
                    ).LastSlide;
                    const isLastSlide =
                      activeIndex === slides.length - 1 && !!LastSlideComp;

                    if (activeSlide.slide_type === "cover") {
                      return <template.CoverSlide {...slideProps} />;
                    }
                    if (isLastSlide && LastSlideComp) {
                      return <LastSlideComp {...slideProps} />;
                    }
                    return <template.ContentSlide {...slideProps} />;
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Slide list */}
          <div
            style={{
              width: 190,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: T.sub,
                marginBottom: 4,
              }}
            >
              슬라이드
            </div>

            {/* 이미지 생성 상태 표시 */}
            {generatingImages && (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: T.accentBg,
                  marginBottom: 4,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    border: `2px solid ${T.accent}`,
                    borderTopColor: "transparent",
                    animation: "spin 1s linear infinite",
                  }}
                />
                <span style={{ fontSize: 11, color: T.accent, fontWeight: 600 }}>
                  이미지 생성 중...
                </span>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              </div>
            )}
            {imageGenError && (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: "#FEF2F2",
                  marginBottom: 4,
                  fontSize: 11,
                  color: "#DC2626",
                  fontWeight: 600,
                }}
              >
                {imageGenError}
              </div>
            )}
            {slides.map((s, i) => {
              const isActive = i === activeIndex;
              return (
                <div
                  key={s.id}
                  onClick={() => handleSelectSlide(i)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    padding: "9px 11px",
                    borderRadius: 10,
                    background: isActive ? T.accentBg : T.white,
                    border: `1px solid ${isActive ? T.accent + "30" : T.border}`,
                    boxShadow: isActive ? "none" : T.shadow,
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 7,
                      flexShrink: 0,
                      overflow: "hidden",
                      background: s.image_url
                        ? undefined
                        : s.slide_type === "last"
                          ? (designConfig.accent_color ?? "#7056F6")
                          : s.slide_type === "cover"
                            ? `linear-gradient(145deg, ${designConfig.accent_color ?? "#7056F6"}22, ${designConfig.accent_color ?? "#7056F6"}08)`
                            : `linear-gradient(${s.gradient_angle}deg, ${s.gradient_from}, ${s.gradient_to}AA)`,
                    }}
                  >
                    {s.image_url && (
                      <Image
                        src={s.image_url}
                        alt=""
                        width={36}
                        height={36}
                        unoptimized
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}
                  </div>
                  <div style={{ overflow: "hidden" }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: isActive ? T.accent : T.text,
                      }}
                    >
                      {s.slide_type === "cover"
                        ? "표지"
                        : i === slides.length - 1 && hasLastSlide
                          ? "마무리"
                          : `슬라이드 ${i}`}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: T.dimLight,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {s.heading}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom actions */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 20,
            padding: "16px 20px",
            borderRadius: T.radius,
            background: T.white,
            boxShadow: T.shadow,
            alignItems: "center",
          }}
        >
          <button
            onClick={() => setRevisionDialogOpen(true)}
            disabled={saving}
            style={{
              ...btnBase,
              whiteSpace: "nowrap",
            }}
          >
            <SendIcon /> 수정 요청
          </button>
          <div style={{ width: 1, height: 32, background: T.border }} />
          <button
            onClick={() => { setExportError(null); handleExport(); }}
            disabled={exportingCurrent || exportingAll}
            style={{
              ...btnBase,
              whiteSpace: "nowrap",
              cursor: exportingCurrent || exportingAll ? "not-allowed" : "pointer",
              opacity: exportingCurrent || exportingAll ? 0.6 : 1,
            }}
          >
            <DownloadIcon />{" "}
            {exportingCurrent ? "저장 중..." : "현재 슬라이드 저장"}
          </button>
          <button
            onClick={() => { setExportError(null); handleExportAll(); }}
            disabled={exportingCurrent || exportingAll}
            style={{
              ...btnBase,
              whiteSpace: "nowrap",
              cursor: exportingCurrent || exportingAll ? "not-allowed" : "pointer",
              opacity: exportingCurrent || exportingAll ? 0.6 : 1,
            }}
          >
            <DownloadIcon /> {exportingAll ? "저장 중..." : "전체 슬라이드 저장"}
          </button>
          <div style={{ width: 1, height: 32, background: T.border }} />
          <button
            onClick={() => setDeleteDialogOpen(true)}
            disabled={card.status === "generating"}
            style={{
              ...btnBase,
              whiteSpace: "nowrap",
              color: T.red,
              cursor: card.status === "generating" ? "not-allowed" : "pointer",
              opacity: card.status === "generating" ? 0.5 : 1,
            }}
          >
            <TrashIcon /> 삭제
          </button>
        </div>
        {exportError && (
          <div
            style={{
              marginTop: 8,
              padding: "8px 14px",
              borderRadius: 8,
              background: "#FEF2F2",
              color: "#DC2626",
              fontSize: 13,
              fontWeight: 500,
            }}
            onClick={() => setExportError(null)}
          >
            {exportError}
          </div>
        )}
        <DeleteCardDialog
          cardId={card.id}
          cardTitle={card.title}
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          redirectAfter
        />
        {/* Revision Request Dialog */}
        {revisionDialogOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Overlay */}
            <div
              onClick={() => {
                setRevisionDialogOpen(false);
                setRevisionNote("");
              }}
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(0,0,0,0.4)",
              }}
            />
            {/* Content */}
            <div
              style={{
                position: "relative",
                width: 440,
                maxWidth: "calc(100% - 32px)",
                background: T.white,
                borderRadius: 16,
                boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
                padding: "28px 28px 24px",
              }}
            >
              <h3
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: T.text,
                  margin: "0 0 16px",
                }}
              >
                수정 요청
              </h3>

              {/* 현재 슬라이드 정보 */}
              {activeSlide && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 10,
                    background: T.bg,
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      flexShrink: 0,
                      overflow: "hidden",
                      background: activeSlide.image_url
                        ? undefined
                        : activeSlide.slide_type === "last"
                          ? (designConfig.accent_color ?? "#7056F6")
                          : activeSlide.slide_type === "cover"
                            ? `linear-gradient(145deg, ${designConfig.accent_color ?? "#7056F6"}22, ${designConfig.accent_color ?? "#7056F6"}08)`
                            : `linear-gradient(${activeSlide.gradient_angle}deg, ${activeSlide.gradient_from}, ${activeSlide.gradient_to}AA)`,
                    }}
                  >
                    {activeSlide.image_url && (
                      <Image
                        src={activeSlide.image_url}
                        alt=""
                        width={40}
                        height={40}
                        unoptimized
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}
                  </div>
                  <div style={{ overflow: "hidden" }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: T.accent,
                      }}
                    >
                      {activeSlide.slide_type === "cover"
                        ? "표지"
                        : activeIndex === slides.length - 1 && hasLastSlide
                          ? "마무리"
                          : `슬라이드 ${activeIndex}`}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: T.dim,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {activeSlide.heading}
                    </div>
                  </div>
                </div>
              )}

              {/* 수정 내용 입력 */}
              <textarea
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                placeholder="어떤 부분을 수정하고 싶으신가요?"
                autoFocus
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  minHeight: 100,
                  padding: "12px 14px",
                  borderRadius: 10,
                  border: `1px solid ${T.border}`,
                  background: T.white,
                  color: T.text,
                  fontSize: 14,
                  lineHeight: 1.6,
                  outline: "none",
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />

              {/* 버튼 영역 */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                  marginTop: 16,
                }}
              >
                <button
                  onClick={() => {
                    setRevisionDialogOpen(false);
                    setRevisionNote("");
                  }}
                  style={{
                    padding: "9px 20px",
                    borderRadius: 10,
                    border: `1px solid ${T.border}`,
                    background: T.white,
                    color: T.sub,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  취소
                </button>
                <button
                  onClick={handleRevisionSubmit}
                  disabled={saving || !revisionNote.trim()}
                  style={{
                    padding: "9px 20px",
                    borderRadius: 10,
                    border: "none",
                    background: T.accent,
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 600,
                    cursor:
                      saving || !revisionNote.trim()
                        ? "not-allowed"
                        : "pointer",
                    opacity: !revisionNote.trim() ? 0.5 : 1,
                    fontFamily: "inherit",
                    boxShadow: "0 1px 3px rgba(49,130,246,0.3)",
                  }}
                >
                  {saving ? "요청 중..." : "확인"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

