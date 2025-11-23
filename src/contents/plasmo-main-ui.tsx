import Extension from "@/components/extension"
import Providers from "@/components/providers"
import cssText from "data-text:~style.css"
import type { PlasmoCSConfig, PlasmoGetInlineAnchor } from "plasmo"

// Selectors for both old and new YouTube layouts
// Old layout typically uses: #secondary.style-scope.ytd-watch-flexy
// New layout may use: #secondary-inner, #secondary, or different structures
const INJECTION_SELECTORS = [
  // Old layout selectors
  "#secondary.style-scope.ytd-watch-flexy",
  "ytd-watch-flexy #secondary",
  "#secondary",
  
  // New layout selectors (various possible structures)
  "#secondary-inner",
  "ytd-watch-flexy #secondary-inner",
  "#columns #secondary",
  "#columns > #secondary",
  "ytd-watch-flexy > #secondary",
  
  // Generic fallbacks
  "ytd-watch-flexy",
  "#columns",
  "[id='secondary']"
]

/**
 * Finds the injection point by trying multiple selectors for both old and new layouts
 * Uses both immediate lookup and MutationObserver for dynamic content
 */
async function findInjectionPoint(): Promise<Element | null> {
  // Try immediate lookup first
  for (const selector of INJECTION_SELECTORS) {
    try {
      const element = document.querySelector(selector)
      if (element) {
        console.log(`[YouTube AI Extension] Found injection point with selector: ${selector}`)
        return element
      }
    } catch (e) {
      // Invalid selector, continue
      continue
    }
  }
  
  // If not found, wait for dynamic content to load using MutationObserver + timeout
  return new Promise((resolve) => {
    let resolved = false
    let attempts = 0
    const maxAttempts = 100 // 10 seconds max wait (100 * 100ms)
    
    // Use MutationObserver to watch for DOM changes
    const observer = new MutationObserver(() => {
      if (resolved) return
      
      for (const selector of INJECTION_SELECTORS) {
        try {
          const element = document.querySelector(selector)
          if (element) {
            console.log(`[YouTube AI Extension] Found injection point with selector: ${selector} (via MutationObserver)`)
            resolved = true
            observer.disconnect()
            resolve(element)
            return
          }
        } catch (e) {
          continue
        }
      }
    })
    
    // Start observing
    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
    
    // Also use polling as backup
    const checkForElement = () => {
      if (resolved) return
      
      attempts++
      
      for (const selector of INJECTION_SELECTORS) {
        try {
          const element = document.querySelector(selector)
          if (element) {
            console.log(`[YouTube AI Extension] Found injection point with selector: ${selector} (after ${attempts} attempts)`)
            resolved = true
            observer.disconnect()
            resolve(element)
            return
          }
        } catch (e) {
          continue
        }
      }
      
      if (attempts >= maxAttempts) {
        observer.disconnect()
        console.warn("[YouTube AI Extension] Could not find injection point after multiple attempts")
        // Final fallback: try to find any reasonable container
        const fallback = document.querySelector("#secondary") || 
                        document.querySelector("ytd-watch-flexy") ||
                        document.querySelector("#columns") ||
                        document.querySelector("#primary")
        if (fallback) {
          console.log("[YouTube AI Extension] Using fallback injection point")
        }
        resolved = true
        resolve(fallback)
        return
      }
      
      setTimeout(checkForElement, 100)
    }
    
    checkForElement()
  })
}

// This function is used to get the CSS style of the extension
export const getStyle = () => {
  const baseFontSize = 12
  let updatedCssText = cssText.replaceAll(":root", ":host(plasmo-csui)")
  const remRegex = /([\d.]+)rem/g
  updatedCssText = updatedCssText.replace(remRegex, (match, remValue) => {
    const pixels = parseFloat(remValue) * baseFontSize
    return `${pixels}px`
  })
  const style = document.createElement("style")
  style.textContent = updatedCssText
  return style
}

export const config: PlasmoCSConfig = {
  matches: ["https://www.youtube.com/*"]
}

export const getInlineAnchor: PlasmoGetInlineAnchor = async () => {
  const element = await findInjectionPoint()
  
  if (!element) {
    console.warn("[YouTube AI Extension] No injection point found, extension may not display correctly")
    // Return a fallback that will be checked again
    return null
  }
  
  return {
    element,
    insertPosition: "afterbegin"
  }
}

export const getShadowHostId = () => "plasmo-inline"

function PlasmoMainUI() {
  return (
    <Providers>
      <Extension />
    </Providers>
  )
}

export default PlasmoMainUI
