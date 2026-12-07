"use client"

import { useState, useEffect, useRef } from "react"
import { X, HelpCircle, ArrowRight, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// Definir los pasos del tutorial
const tutorialSteps = [
  {
    title: "Bienvenido a la Calculadora Granate",
    description:
      "Esta guía te ayudará a entender cómo usar la aplicación. Puedes cerrarla en cualquier momento y volver a abrirla desde el botón de ayuda.",
    target: null,
    position: "center",
  },
  {
    title: "Navegación por pestañas",
    description:
      "La aplicación tiene tres pestañas principales: Clasificación, Partidos y Opciones.",
    target: ".tabs-list",
    position: "bottom",
  },
  {
    title: "Simula una jornada",
    description: "Elige la jornada e introduce los marcadores. La clasificación se actualiza automáticamente mientras escribes.",
    target: ".match-fixtures",
    position: "right",
  },
  {
    title: "Consulta la clasificación",
    description: "Aquí puedes ver al instante cómo afectan tus resultados. Las marcas laterales indican ascenso, playoff y descenso.",
    target: ".standings-table",
    position: "left",
  },
  {
    title: "Predicciones de partidos",
    description: "En esta pestaña puedes ver las probabilidades de los partidos pendientes calculadas con el modelo de Pronósticos.",
    target: "[role='tab'][id$='-trigger-predictions_ai']",
    position: "bottom",
  },
  {
    title: "Opciones de los equipos",
    description: "Aquí puedes consultar sus opciones de ascenso, playoff y permanencia con el mismo modelo que en Pronósticos.",
    target: "[role='tab'][id$='-trigger-team_objectives']",
    position: "bottom",
  },
  {
    title: "¡Listo para empezar!",
    description:
      "Ya conoces las funciones básicas de la Calculadora Granate. ¡Disfruta explorando los posibles resultados de la liga!",
    target: null,
    position: "center",
  },
]

interface TutorialGuideProps {
  onComplete?: () => void
}

export default function TutorialGuide({ onComplete }: TutorialGuideProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const [highlightStyle, setHighlightStyle] = useState({})
  const [tooltipStyle, setTooltipStyle] = useState({})

  // Función para enviar eventos a Google Analytics
  const sendGAEvent = (eventName: string, eventParams?: Record<string, any>) => {
    if (typeof window !== "undefined" && "gtag" in window) {
      // @ts-ignore
      window.gtag("event", eventName, eventParams)
      console.log(`GA Event: ${eventName}`, eventParams)
    }
  }

  // Measure the actual card and keep every step inside the viewport.
  useEffect(() => {
    if (!isOpen || currentStep === 0) return

    const step = tutorialSteps[currentStep]
    const target = step.target ? document.querySelector(step.target) : null
    if (target && target.getClientRects().length) {
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" })
    }

    const position = () => {
      const card = tooltipRef.current
      if (!card) return
      const margin = 16
      const gap = 12
      const width = window.innerWidth
      const height = window.innerHeight
      const box = card.getBoundingClientRect()
      const rect = target?.getClientRects().length ? target.getBoundingClientRect() : null
      // Missing targets (including inactive tab panels) get a centered card.
      let left = (width - box.width) / 2
      let top = (height - box.height) / 2
      setHighlightStyle({})
      if (rect && rect.bottom > 0 && rect.top < height) {
        setHighlightStyle({
          position: "fixed", top: Math.max(0, rect.top), left: Math.max(0, rect.left),
          width: Math.min(rect.right, width) - Math.max(0, rect.left),
          height: Math.min(rect.bottom, height) - Math.max(0, rect.top),
        })
        left = rect.left + (rect.width - box.width) / 2
        top = rect.bottom + gap
        if (step.position === "right") {
          left = rect.right + gap
          top = rect.top + (rect.height - box.height) / 2
          if (left + box.width > width - margin) left = rect.left - box.width - gap
        } else if (step.position === "left") {
          left = rect.left - box.width - gap
          top = rect.top + (rect.height - box.height) / 2
          if (left < margin) left = rect.right + gap
        } else if (top + box.height > height - margin) {
          top = rect.top - box.height - gap
        }
      }
      setTooltipStyle({
        position: "fixed",
        left: Math.max(margin, Math.min(left, width - box.width - margin)),
        top: Math.max(margin, Math.min(top, height - box.height - margin)),
      })
    }

    position()
    const frame = requestAnimationFrame(position)
    window.addEventListener("resize", position)
    window.addEventListener("scroll", position, true)
    const observer = new ResizeObserver(position)
    if (tooltipRef.current) observer.observe(tooltipRef.current)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", position)
      window.removeEventListener("scroll", position, true)
      observer.disconnect()
    }
  }, [currentStep, isOpen])

  // Manejar el avance al siguiente paso
  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      const nextStep = currentStep + 1
      setCurrentStep(nextStep)
      sendGAEvent("tutorial_next_step", {
        from_step: currentStep + 1,
        to_step: nextStep + 1,
        step_title: tutorialSteps[nextStep].title,
      })
    } else {
      completeTutorial(true)
    }
  }

  // Manejar el retroceso al paso anterior
  const handlePrevious = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1
      setCurrentStep(prevStep)
      sendGAEvent("tutorial_prev_step", {
        from_step: currentStep + 1,
        to_step: prevStep + 1,
        step_title: tutorialSteps[prevStep].title,
      })
    }
  }

  // Completar el tutorial
  const completeTutorial = (finished = false) => {
    setIsOpen(false)
    try { localStorage.setItem("hasSeenTutorial", "true") } catch { /* Storage may be disabled. */ }

    if (finished) {
      sendGAEvent("tutorial_completed", { steps_viewed: currentStep + 1 })
    } else {
      sendGAEvent("tutorial_skipped", {
        last_step_viewed: currentStep + 1,
        last_step_title: tutorialSteps[currentStep].title,
      })
    }

    if (onComplete) onComplete()
  }

  // Reiniciar el tutorial
  const startTutorial = () => {
    setCurrentStep(0)
    setIsOpen(true)
    sendGAEvent("tutorial_manual_start")
  }

  return (
    <>
      {/* Botón para abrir el tutorial */}
      <Button
        variant="outline"
        size="sm"
        onClick={startTutorial}
        className="fixed bottom-4 right-4 z-50 rounded-full w-10 h-10 p-0 flex items-center justify-center"
        aria-label="Abrir tutorial"
      >
        <HelpCircle className="h-5 w-5" />
      </Button>

      {/* Overlay del tutorial */}
      {isOpen && currentStep > 0 && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          {/* Resaltado del elemento */}
          {tutorialSteps[currentStep].target && (
            <div className="absolute border-2 border-primary rounded-md z-[60] animate-pulse" style={highlightStyle} />
          )}

          {/* Tooltip con la información del paso */}
          <div
            ref={tooltipRef}
            role="dialog"
            aria-modal="true"
            aria-label={tutorialSteps[currentStep].title}
            className={cn(
              "bg-card border rounded-lg shadow-lg p-4 w-[calc(100vw-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto z-[70]",
              tutorialSteps[currentStep].target ? "absolute" : "relative",
            )}
            style={tutorialSteps[currentStep].target ? tooltipStyle : {}}
          >
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-lg">{tutorialSteps[currentStep].title}</h3>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => completeTutorial(false)}
                aria-label="Cerrar tutorial"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <p className="text-muted-foreground mb-4">{tutorialSteps[currentStep].description}</p>

            <div className="flex flex-wrap gap-3 justify-between items-center">
              <div>
                <span className="text-sm text-muted-foreground">
                  Paso {currentStep + 1} de {tutorialSteps.length}
                </span>
              </div>
              <div className="flex gap-2">
                {currentStep > 0 && (
                  <Button variant="outline" size="sm" onClick={handlePrevious} className="flex items-center">
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    Anterior
                  </Button>
                )}
                <Button variant="default" size="sm" onClick={handleNext} className="flex items-center">
                  {currentStep < tutorialSteps.length - 1 ? (
                    <>
                      Siguiente
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </>
                  ) : (
                    "Finalizar"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Diálogo de bienvenida para nuevos usuarios */}
      <Dialog
        open={isOpen && currentStep === 0}
        onOpenChange={(open) => {
          if (!open) completeTutorial(false)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Bienvenido a la Calculadora Granate</DialogTitle>
            <DialogDescription>
              Esta aplicación te permite predecir resultados y ver cómo afectarían a la clasificación de la liga.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p>¿Te gustaría ver un breve tutorial sobre cómo usar la aplicación?</p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  completeTutorial(false)
                  sendGAEvent("tutorial_welcome_skip")
                }}
              >
                No, gracias
              </Button>
              <Button
                onClick={() => {
                  handleNext()
                  sendGAEvent("tutorial_welcome_start")
                }}
              >
                Sí, mostrar tutorial
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
