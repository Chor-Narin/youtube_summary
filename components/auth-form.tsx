import { ThemeSupa } from "@supabase/auth-ui-shared"
import { Auth } from "@supabase/auth-ui-react"
import { useAtomValue, useSetAtom } from "jotai"
import React, { useEffect, useState } from "react"

import { Button } from "./ui/button"
import { supabase } from "@/lib/supabase"
import { sessionAtom } from "@/lib/atoms/auth"

interface AuthFormProps {}

export default function AuthForm({}: AuthFormProps) {
  const setSession = useSetAtom(sessionAtom)
  const session = useAtomValue(sessionAtom)
  const [isPremium, setIsPremium] = useState(false)

  useEffect(() => {
    supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (currentSession) {
        setSession(currentSession)
        const { data, error } = await supabase
          .from("users")
          .select("subscription_status")
          .eq("id", currentSession.user.id)
          .single()

        if (data) {
          setIsPremium(data.subscription_status === "premium")
        }
      } else {
        setSession(null)
        setIsPremium(false)
      }
    })
  }, [setSession])

  const handleUpgrade = async () => {
    if (session?.user) {
      const { error } = await supabase
        .from("users")
        .update({ subscription_status: "premium" })
        .eq("id", session.user.id)

      if (!error) {
        setIsPremium(true)
        alert("Upgraded to Premium!")
      } else {
        alert("Failed to upgrade.")
        console.error("Upgrade error:", error)
      }
    }
  }

  if (!session) {
    return (
      <div className="flex flex-row w-full justify-between items-center sticky top-0 z-10 bg-white dark:bg-[#0f0f0f] pt-3.5 pb-2 px-3">
        <div className="grid gap-4 w-full p-3 border-[0.5px] rounded-md border-zinc-200 dark:border-zinc-800  group">
          <Auth
            supabaseClient={supabase}
            appearance={{ theme: ThemeSupa }}
            providers={["google"]}
            redirectTo={window.location.origin}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center p-4">
      {isPremium ? (
        <p className="text-lg font-semibold text-green-600">You are a Premium user!</p>
      ) : (
        <>
          <p className="text-md mb-4">Upgrade to access all features.</p>
          <Button onClick={handleUpgrade} className="w-full">
            Upgrade to Premium
          </Button>
        </>
      )}
      <Button onClick={() => supabase.auth.signOut()} className="mt-4 w-full">
        Sign Out
      </Button>
    </div>
  )
}
