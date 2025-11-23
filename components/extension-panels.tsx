import Chat from "@/components/chat"
import Summary from "@/components/summary"
import Transcript from "@/components/transcript"
import { useExtension } from "@/contexts/extension-context"
import { sessionAtom } from "@/lib/atoms/auth"
import { supabase } from "@/lib/supabase"
import { useAtomValue } from "jotai"
import React, { useEffect, useState } from "react"

import AuthForm from "./auth-form"
import { Button } from "./ui/button"

const FREE_TIER_LIMIT = 5

interface ExtensionPanelsProps {}

export default function ExtensionPanels({}: ExtensionPanelsProps) {
  const { extensionPanel } = useExtension()

  const session = useAtomValue(sessionAtom)
  const [usage, setUsage] = useState(0)
  const [isPremium, setIsPremium] = useState(false)

  useEffect(() => {
    async function fetchUserData() {
      if (session?.user) {
        const { data, error } = await supabase
          .from("users")
          .select("usage, subscription_status")
          .eq("id", session.user.id)
          .single()

        if (data) {
          setUsage(data.usage)
          setIsPremium(data.subscription_status === "premium")
        } else if (error) {
          console.error("Error fetching user data:", error)
        }
      }
    }
    fetchUserData()
  }, [session])

  if (!session) {
    return (
      <div>
        <AuthForm />
      </div>
    )
  }
  return (
    <div className="flex flex-col h-full">
      {!isPremium && (
        <div className="p-2 bg-yellow-100 text-yellow-800 text-sm text-center">
          You have used {usage} of {FREE_TIER_LIMIT} free summaries.{" "}
          {usage >= FREE_TIER_LIMIT && (
            <span className="font-bold">Upgrade to Premium!</span>
          )}
        </div>
      )}
      <div className="flex-grow">
        {extensionPanel === "Summary" && <Summary />}
        {extensionPanel === "Transcript" && <Transcript />}
        {extensionPanel === "Chat" && <Chat />}
      </div>
      {!isPremium && usage >= FREE_TIER_LIMIT && (
        <div className="p-2">
          <AuthForm /> {/* This will show the upgrade button for non-premium users */}
        </div>
      )}
    </div>
  )
}