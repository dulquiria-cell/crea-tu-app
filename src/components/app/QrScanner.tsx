import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { CameraOff } from "lucide-react";

type QrScannerProps = {
  onScan: (value: string) => void;
};

export function QrScanner({ onScan }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handledRef = useRef(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let rafId = 0;

    const stopStream = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    };

    const tick = () => {
      if (!active || handledRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            const img = ctx.getImageData(0, 0, w, h);
            const code = jsQR(img.data, w, h, { inversionAttempts: "dontInvert" });
            if (code?.data) {
              handledRef.current = true;
              stopStream();
              onScanRef.current(code.data);
              return;
            }
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    const start = async () => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setError("Este navegador no permite abrir la cámara. Puedes pegar el enlace de tu amigo abajo.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) {
          stopStream();
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setReady(true);
          rafId = requestAnimationFrame(tick);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.name : "";
        if (msg === "NotAllowedError" || msg === "PermissionDeniedError") {
          setError("No diste permiso para usar la cámara. Actívalo en los ajustes del navegador o pega el enlace abajo.");
        } else if (msg === "NotFoundError") {
          setError("No encontramos una cámara en este dispositivo. Puedes pegar el enlace de tu amigo abajo.");
        } else {
          setError("No pudimos abrir la cámara. Intenta de nuevo o pega el enlace abajo.");
        }
      }
    };

    void start();

    return () => {
      active = false;
      stopStream();
    };
  }, []);

  if (error) {
    return (
      <div className="mx-auto flex h-56 w-56 flex-col items-center justify-center rounded-3xl bg-muted p-4 text-center">
        <CameraOff className="mb-2 h-8 w-8 text-muted-foreground" />
        <p className="text-xs font-semibold text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative mx-auto h-56 w-56 overflow-hidden rounded-3xl bg-foreground/90">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="h-full w-full object-cover"
      />
      <canvas ref={canvasRef} className="hidden" />
      <div className="pointer-events-none absolute inset-6 rounded-2xl border-4 border-primary" />
      {ready ? (
        <div className="pointer-events-none absolute inset-x-6 top-1/2 h-0.5 animate-pulse bg-primary" />
      ) : (
        <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs font-semibold text-background/90">
          Abriendo cámara…
        </p>
      )}
    </div>
  );
}
