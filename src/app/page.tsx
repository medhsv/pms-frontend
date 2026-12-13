"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppLoader } from "@/components/AppLoader";
import { api, ApiError } from "@/lib/api";
import { isProfileComplete, type UserOut } from "@/lib/types";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    api
      .get<UserOut>("/v1/users/me")
      .then((user) => {
        router.replace(isProfileComplete(user) ? "/home" : "/auth");
      })
      .catch((err) => {
        if (err instanceof ApiError) router.replace("/auth");
        else router.replace("/auth");
      });
  }, [router]);

  return <AppLoader />;
}
