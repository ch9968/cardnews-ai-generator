"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface DashboardPollerProps {
  hasGenerating: boolean;
}

// 최대 폴링 시간: 10분 (600초). 이 이후에도 generating 상태면 폴링을 중단합니다.
const MAX_POLL_DURATION_MS = 10 * 60 * 1000;

/**
 * generating 상태 카드가 있을 때 3초마다 페이지를 자동 갱신합니다.
 * 서버 컴포넌트(DashboardPage)가 최신 데이터를 다시 불러오게 됩니다.
 * 10분이 지나도 generating 상태가 유지되면 폴링을 자동 중단합니다.
 */
export function DashboardPoller({ hasGenerating }: DashboardPollerProps) {
  const router = useRouter();
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (!hasGenerating) {
      startTimeRef.current = null;
      return;
    }

    if (startTimeRef.current === null) {
      startTimeRef.current = Date.now();
    }

    let timer: ReturnType<typeof setTimeout>;
    const poll = () => {
      if (
        startTimeRef.current !== null &&
        Date.now() - startTimeRef.current > MAX_POLL_DURATION_MS
      ) {
        return;
      }
      router.refresh();
      timer = setTimeout(poll, 3000);
    };
    timer = setTimeout(poll, 3000);

    return () => clearTimeout(timer);
  }, [hasGenerating, router]);

  return null;
}
