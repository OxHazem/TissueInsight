/*  File: app/page.tsx  (or wherever you had it)  */
"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  ArrowRight,
  DnaIcon as DNA,
  FileText,
  MessageSquare,
  Upload,
  Users,
  ChevronDown,
  Database,
  BookOpen,
} from "lucide-react";

export default function Home() {
  /* ───────────────────────────────
        state & refs
  ────────────────────────────────*/
  const [isClient, setIsClient] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [particles, setParticles] = useState<any[]>([]);
  const [hasScrolled, setHasScrolled] = useState(false);

  const sections = ["home", "documentation", "chatbot", "upload", "about"];
  const sectionRefs = useRef<HTMLElement[]>([]);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ───────────────────────────────
        mount
  ────────────────────────────────*/
  useEffect(() => {
    setIsClient(true);

    /* brand-coloured particles */
    setParticles(
      Array.from({ length: 50 }, (_, i) => ({
        id: i,
        top: `${Math.random() * 100}%`,
        left: `${Math.random() * 100}%`,
        size: `${Math.random() * 6 + 1}px`,
        opacity: Math.random() * 0.7 + 0.3,
        animationDuration: `${Math.random() * 10 + 10}s`,
        color: ["#21306F", "#5EB88B", "#F06FA0", "#F8C94E"][
          Math.floor(Math.random() * 4)
        ],
      }))
    );
  }, []);

  /* ───────────────────────────────
        snap-scroll, wheel, key etc.
        (unchanged from original)
  ────────────────────────────────*/
  useEffect(() => {
    if (!isClient) return;

    sectionRefs.current = sectionRefs.current.slice(0, sections.length);

    const handleScroll = () => {
      if (isScrolling) return;

      if (!hasScrolled && window.scrollY > 0) setHasScrolled(true);

      const pageYOffset = window.scrollY;
      const windowHeight = window.innerHeight;
      let newActiveSection = 0;

      sectionRefs.current.forEach((ref, index) => {
        if (!ref) return;
        const sectionTop = ref.offsetTop;
        const sectionBottom = sectionTop + ref.offsetHeight;

        if (
          pageYOffset >= sectionTop - windowHeight * 0.3 &&
          pageYOffset < sectionBottom - windowHeight * 0.3
        ) {
          newActiveSection = index;
        }
      });

      if (newActiveSection !== activeSection) setActiveSection(newActiveSection);

      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

      scrollTimeoutRef.current = setTimeout(() => {
        const closestSection = findClosestSection(pageYOffset);
        if (closestSection !== null && closestSection !== activeSection) {
          initiateScrollToSection(closestSection);
        }
      }, 100);
    };

    const findClosestSection = (scrollY: number) => {
      let closestSection: number | null = null;
      let minDistance = Infinity;
      sectionRefs.current.forEach((ref, idx) => {
        if (!ref) return;
        const distance = Math.abs(ref.offsetTop - scrollY);
        if (distance < minDistance) {
          minDistance = distance;
          closestSection = idx;
        }
      });
      return closestSection;
    };

    const handleWheel = (e: WheelEvent) => {
      if (isScrolling) {
        e.preventDefault();
        return;
      }
      const direction = e.deltaY > 0 ? 1 : -1;
      let targetSection = activeSection + direction;
      if (targetSection >= 0 && targetSection < sections.length) {
        e.preventDefault();
        initiateScrollToSection(targetSection);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", handleWheel);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, [isClient, activeSection, isScrolling, sections.length, hasScrolled]);

  useEffect(() => {
    if (!isClient) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isScrolling) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        if (activeSection < sections.length - 1) {
          e.preventDefault();
          initiateScrollToSection(activeSection + 1);
        }
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        if (activeSection > 0) {
          e.preventDefault();
          initiateScrollToSection(activeSection - 1);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isClient, activeSection, isScrolling, sections.length]);

  useEffect(() => {
    if (!isClient) return;
    const handleResize = () => {
      sectionRefs.current.forEach((ref) => {
        if (ref) ref.style.minHeight = `${window.innerHeight}px`;
      });
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    const hideNavbarEvent = new CustomEvent("hideNavbar", {
      detail: { hidden: hasScrolled },
    });
    window.dispatchEvent(hideNavbarEvent);
  }, [hasScrolled, isClient]);

  const initiateScrollToSection = (idx: number) => {
    setIsScrolling(true);
    document.body.classList.add("is-scrolling");
    if (sectionRefs.current[idx]) {
      sectionRefs.current[idx].scrollIntoView({ behavior: "smooth" });
      setActiveSection(idx);
      if (!hasScrolled && idx > 0) setHasScrolled(true);
    }
    setTimeout(() => {
      setIsScrolling(false);
      document.body.classList.remove("is-scrolling");
    }, 1000);
  };

  /* ───────────────────────────────
        1)  chatbot auto-conversation
  ────────────────────────────────*/
  const demoStarted = useRef(false);

  useEffect(() => {
    if (!isClient) return;
    if (!sectionRefs.current[2]) return;

    const addMessage = (
      text: string,
      sender: "user" | "ai",
      simulateTyping = false
    ) => {
      const container = document.getElementById("chat-messages");
      if (!container) return;

      if (simulateTyping) {
        const holder = document.createElement("div");
        holder.className =
          "bg-brand-navy/10 rounded-lg p-2 mr-auto max-w-[80%] flex items-center";
        holder.innerHTML =
          '<div class="typing-dots"><div></div><div></div><div></div></div>';
        container.appendChild(holder);
        container.scrollTop = container.scrollHeight;

        let i = 0;
        const intv = setInterval(() => {
          if (i < text.length) {
            if (holder.querySelector(".typing-dots")) {
              holder.removeChild(holder.querySelector(".typing-dots") as Node);
              holder.innerHTML =
                '<p class="text-xs text-left">' + text.substring(0, i + 1) + "</p>";
            } else {
              (holder.querySelector("p") as HTMLElement).textContent =
                text.substring(0, i + 1);
            }
            i++;
            container.scrollTop = container.scrollHeight;
          } else {
            clearInterval(intv);
          }
        }, 30);
      } else {
        const msg = document.createElement("div");
        msg.className =
          sender === "user"
            ? "bg-gray-100 dark:bg-gray-700 rounded-lg p-2 ml-auto max-w-[80%]"
            : "bg-brand-navy/10 rounded-lg p-2 mr-auto max-w-[80%]";
        msg.innerHTML = '<p class="text-xs text-left">' + text + "</p>";
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
      }
    };

    const startDemoConversation = () => {
      if (demoStarted.current) return;
      demoStarted.current = true;
      const convo = [
        {
          sender: "user" as const,
          text: "Can you explain how genetic mutations contribute to cancer development?",
          delay: 800,  // Slightly longer initial delay
        },
        {
          sender: "ai" as const,
          text: "Genetic mutations alter the normal function of genes that control cell growth and division. Key types include:\n- Oncogene activation (accelerates growth)\n- Tumor suppressor inactivation (removes controls)\n- DNA repair gene mutations (allows mutations to accumulate)",
          typing: true,
          delay: 2000,  // Longer thinking time before response
          typingSpeed: 40,  // Slower typing speed
        },
        {
          sender: "user" as const,
          text: "What specific markers does your model look for in breast cancer?",
          delay: 8000,  // Longer pause before next question
        },
        {
          sender: "ai" as const,
          text: "Our breast cancer analysis examines several key genetic markers including:\n- BRCA1/BRCA2 mutations\n- HER2 amplification status\n- Hormone receptor expression (ER/PR)\n- PIK3CA mutations\n- TP53 mutations",
          typing: true,
          delay: 3500,  // Longer thinking time
          typingSpeed: 30,  // Even slower typing for complex info
        },
        {
          sender: "user" as const,
          text: "How accurate is your prediction model?",
          delay: 6000,  // Longer pause before final question
        },
        {
          sender: "ai" as const,
          text: "Our deep learning model achieves 96.8% accuracy in clinical validation studies, with a false positive rate of just 2.3%. It analyzes over 500 biomarkers simultaneously for comprehensive risk assessment.",
          typing: true,
          delay: 8000,
          typingSpeed: 35,
        },
        {
          sender: "ai" as const,
          text: "Would you like me to explain any of these points in more detail?",
          typing: true,
          delay: 7000,  // Additional follow-up
          typingSpeed: 40,
        }
      ];
      const container = document.getElementById("chat-messages");
      if (container) container.innerHTML = "";

      let idx = 0;
      const play = () => {
        if (idx < convo.length) {
          const m = convo[idx];
          setTimeout(() => {
            addMessage(m.text, m.sender, (m as any).typing);
            idx++;
            play();
          }, m.delay);
        }
      };
      play();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startDemoConversation();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.5 }
    );

    observer.observe(sectionRefs.current[2]);
    return () => observer.disconnect();
  }, [isClient, sectionRefs]);

  /* ───────────────────────────────
        2)  Generic reveal-on-scroll
  ────────────────────────────────*/
  useEffect(() => {
    if (!isClient) return;
    const els = document.querySelectorAll(".reveal");
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [isClient]);

  /* ───────────────────────────────
        DNA helix component (updated with brand colors)
  ────────────────────────────────*/
  const DNAHelix = () => {
    if (!isClient) return null;
    return (
      <div className="relative h-32 w-32 mx-auto">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="absolute w-full h-full">
            <div
              className="absolute h-2 w-2 rounded-full"
              style={{
                left: `${50 + 30 * Math.cos(i * 0.6)}%`,
                top: `${i * 10}%`,
                backgroundColor: "#F06FA0", // Rose-Pink from brand kit
                animation: `pulseDNA 1.5s infinite ${i * 0.1}s`,
              }}
            />
            <div
              className="absolute h-2 w-2 rounded-full"
              style={{
                right: `${50 + 30 * Math.cos(i * 0.6)}%`,
                top: `${i * 10}%`,
                backgroundColor: "#21306F", // Navy from brand kit
                animation: `pulseDNA 1.5s infinite ${i * 0.1 + 0.2}s`,
              }}
            />
            {i % 2 === 0 && (
              <div
                className="absolute h-0.5"
                style={{
                  width: `${60 - 60 * Math.abs(Math.cos(i * 0.6))}%`,
                  left: `${20 + 30 * Math.cos(i * 0.6)}%`,
                  top: `${i * 10 + 1}%`,
                  backgroundColor: "#F8C94E", // Golden-Yellow from brand kit
                }}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  /* ───────────────────────────────
        SSR fallback
  ────────────────────────────────*/
  if (!isClient) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading...</div>
      </div>
    );
  }

  /* ───────────────────────────────
        R E N D E R
  ────────────────────────────────*/
  return (
    <div className="snap-mandatory snap-y overflow-x-hidden">
      {/* navigation dots */}
      <div className="fixed right-6 top-1/2 transform -translate-y-1/2 z-50">
        <div className="flex flex-col space-y-4">
          {sections.map((_, index) => (
            <button
              key={index}
              onClick={() => initiateScrollToSection(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${activeSection === index
                ? "bg-brand-navy scale-125"
                : "bg-gray-300 dark:bg-gray-600 hover:bg-brand-mint dark:hover:bg-brand-mint"
                }`}
            />
          ))}
        </div>
      </div>

      {/* ───────── Hero ───────── */}
      <section
        ref={(el) => (sectionRefs.current[0] = el!)}
        className="snap-start min-h-[90vh] h-[90dvh] flex flex-col items-center justify-center px-4 text-center relative overflow-hidden"
      >
        <div className="max-w-3xl space-y-3 z-10"> {/* reduced space-y-4 to space-y-3 */}
          <DNAHelix />
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl text-brand-navy reveal">
            Advanced Cancer Prediction Platform
          </h1>
          <p className="mx-auto max-w-[600px] text-muted-foreground md:text-lg reveal">
            Unlock the secrets of genetic data with our powerful AI-driven
            analysis tools. Upload your data, chat with our model, and gain
            valuable insights.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 reveal" data-delay="1">
            <Button
              asChild
              size="default"
              className="bg-brand-navy hover:bg-brand-navy-800 text-white"
            >
              <Link href="/documentation">
                View Documentation
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="default"
              variant="outline"
              className="border-brand-mint text-brand-mint hover:bg-brand-mint/10"
            >
              <Link href="/chatbot">
                Try the Chatbot
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="absolute bottom-6 w-full flex justify-center"> {/* changed from bottom-10 to bottom-6 */}
          <button
            onClick={() => initiateScrollToSection(1)}
            className="text-muted-foreground hover:text-brand-navy transition-colors duration-300 flex flex-col items-center"
          >
            <span className="mb-2">Explore More</span>
            <ChevronDown className="animate-bounce h-6 w-6" />
          </button>
        </div>

        {/* Floating particles */}
        <div className="absolute inset-0 -z-10 opacity-20">
          {particles.map((p) => (
            <div
              key={p.id}
              className="absolute rounded-full"
              style={{
                top: p.top,
                left: p.left,
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                opacity: p.opacity,
                animation: `float ${p.animationDuration} linear infinite`,
              }}
            />
          ))}
        </div>
      </section>

      {/* ───────── Documentation ───────── */}
      <section
        ref={(el) => (sectionRefs.current[1] = el!)}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-white to-brand-mint-50 dark:from-gray-950 dark:to-brand-navy-900"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2 reveal">
            <div className="bg-brand-navy/10 p-3 rounded-full">
              <BookOpen className="h-10 w-10 text-brand-navy" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-brand-navy reveal">
            Comprehensive Documentation
          </h2>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto reveal" data-delay="1">
            Our detailed documentation guides you through every aspect of the
            cancer prediction platform.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6">
            {[
              {
                title: "Getting Started",
                icon: <FileText className="h-6 w-6 text-brand-navy" />,
                description: "Learn the basics and set up your account.",
              },
              {
                title: "API Reference",
                icon: <Database className="h-6 w-6 text-brand-navy" />,
                description: "Integrate our tools into your systems.",
              },
              {
                title: "Tutorials",
                icon: <BookOpen className="h-6 w-6 text-brand-navy" />,
                description: "Step-by-step guides for common use cases.",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-brand-mint/20 dark:border-gray-700 reveal"
                data-delay={idx + 1}
              >
                <div className="flex justify-center mb-2">{item.icon}</div>
                <h3 className="text-base font-bold mb-1 text-brand-navy">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  {item.description}
                </p>
                <Button
                  variant="ghost"
                  className="text-brand-mint hover:text-brand-mint/80 hover:bg-brand-mint/10 p-0 text-sm"
                >
                  Learn more →
                </Button>
              </div>
            ))}
          </div>

          <Button
            asChild
            size="default"
            className="bg-brand-navy hover:bg-brand-navy-800 text-white mt-6 reveal"
            data-delay="4"
          >
            <Link href="/documentation">
              Explore Documentation
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ───────── Chatbot ───────── */}
      <section
        ref={(el) => (sectionRefs.current[2] = el!)}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-brand-mint-50 to-white dark:from-brand-navy-900 dark:to-gray-950"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2 reveal">
            <div className="bg-brand-mint/20 p-3 rounded-full">
              <MessageSquare className="h-10 w-10 text-brand-mint" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-brand-navy reveal">
            AI-Powered Chatbot
          </h2>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto reveal" data-delay="1">
            Interact with our advanced AI assistant to analyze genomic data and
            answer your research questions.
          </p>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-brand-mint/20 dark:border-gray-700 p-3 mt-5 max-w-xl mx-auto reveal" data-delay="2">
            <div
              className="flex flex-col space-y-2 max-h-48 overflow-y-auto"
              id="chat-messages"
            />
            <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Try the full chatbot to ask questions..."
                  className="flex-1 px-3 py-1 text-sm rounded-md border border-brand-mint/30 dark:border-gray-600 bg-transparent focus:outline-none focus:ring-1 focus:ring-brand-mint"
                  disabled
                />
                <Button
                  size="sm"
                  className="text-xs py-1 px-2 bg-brand-mint hover:bg-brand-mint-700 text-white"
                  disabled
                >
                  Send
                  <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          <Button
            asChild
            size="default"
            className="bg-brand-mint hover:bg-brand-mint-700 text-brand-navy mt-5 reveal"
            data-delay="3"
          >
            <Link href="/chatbot">
              Try the Chatbot
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ───────── Upload ───────── */}
      <section
        ref={(el) => (sectionRefs.current[3] = el!)}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-white to-brand-mint-50 dark:from-gray-950 dark:to-brand-navy-900"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2 reveal">
            <div className="bg-brand-pink/10 p-3 rounded-full">
              <Upload className="h-10 w-10 text-brand-pink" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-brand-navy reveal">
            Upload and Analyze
          </h2>

          <p
            className="text-lg text-muted-foreground max-w-2xl mx-auto reveal"
            data-delay="1"
          >
            Securely upload genetic data for advanced analysis with data
            privacy.
          </p>

          <div
            className="border-2 border-dashed border-brand-mint/30 dark:border-gray-700 rounded-xl p-4 text-center hover:border-brand-mint hover:bg-brand-mint/5 transition-colors max-w-xl mx-auto mt-5 reveal"
            data-delay="2"
          >
            <Upload className="h-8 w-8 mx-auto text-gray-400 dark:text-gray-500 mb-3" />
            <h3 className="text-base font-medium mb-1 text-brand-navy">
              Drag and drop your files
            </h3>
            <p className="text-muted-foreground text-sm mb-3">or</p>
            <Button
              size="sm"
              className="relative bg-brand-pink hover:bg-brand-pink-700 text-white"
            >
              Browse Files
              <input
                type="file"
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </Button>
            <p className="text-xs text-muted-foreground mt-3">
              Supported formats: FASTQ, BAM, VCF
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                title: "Secure Transfer",
                description:
                  "End-to-end encryption keeps your data private.",
              },
              {
                title: "Fast Processing",
                description:
                  "Advanced algorithms analyze your data efficiently.",
              },
              {
                title: "Detailed Reports",
                description:
                  "Receive comprehensive reports with insights.",
              },
            ].map((f, idx) => (
              <div key={idx} className="p-2 reveal" data-delay={idx + 1}>
                <h3 className="text-base font-medium mb-1 text-brand-navy">
                  {f.title}
                </h3>
                <p className="text-xs text-muted-foreground">{f.description}</p>
              </div>
            ))}
          </div>

          <Button
            asChild
            size="default"
            className="bg-brand-pink hover:bg-brand-pink-700 text-white mt-5 reveal"
            data-delay="3"
          >
            <Link href="/upload">
              Start Uploading
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ───────── About ───────── */}
      <section
        ref={(el) => (sectionRefs.current[4] = el!)}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-brand-mint-50 to-white dark:from-brand-navy-900 dark:to-gray-950"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2 reveal">
            <div className="bg-brand-yellow/20 p-3 rounded-full">
              <Users className="h-10 w-10 text-brand-yellow" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-brand-navy reveal">
            About Our Platform
          </h2>

          <p
            className="text-lg text-muted-foreground max-w-2xl mx-auto reveal"
            data-delay="1"
          >
            Our team built this platform to revolutionize cancer prediction and
            treatment.
          </p>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: "Our Mission",
                content:
                  "We're dedicated to democratizing access to advanced cancer prediction technologies. By combining cutting-edge AI with genomic analysis, we aim to enable earlier detection and more personalized treatment approaches.",
                bullets: ["Improve early detection rates by 40%", "Reduce false positives through AI analysis"],
              },
              {
                title: "Technology",
                content:
                  "Our platform leverages state-of-the-art machine learning algorithms trained on one of the largest curated cancer genomics datasets available.",
                bullets: ["Deep learning models with 96.8% accuracy", "Analysis of 500+ biomarkers simultaneously"],
              },
            ].map((card, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-md border border-brand-mint/20 dark:border-gray-700 reveal"
                data-delay={idx + 1}
              >
                <h3 className="text-lg font-bold mb-1 text-brand-navy">
                  {card.title}
                </h3>
                <p className="text-xs text-muted-foreground">{card.content}</p>
                <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <h4 className="font-medium mb-1 text-xs text-brand-mint">
                    {idx === 0 ? "Key Goals:" : "Technical Highlights:"}
                  </h4>
                  <ul className="space-y-1 text-xs text-muted-foreground text-left list-disc pl-5">
                    {card.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { value: "10K+", label: "Genomes Analyzed" },
              { value: "98.3%", label: "Accuracy Rate" },
              { value: "150+", label: "Research Partners" },
              { value: "24/7", label: "AI Support" },
            ].map((stat, idx) => (
              <div key={idx} className="p-2 reveal" data-delay={idx + 1}>
                <div className="text-xl font-bold text-brand-pink mb-1">
                  {stat.value}
                </div>
                <div className="text-xs text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <Button
            asChild
            size="default"
            className="bg-brand-yellow hover:bg-brand-yellow-700 text-brand-navy font-medium mt-5 reveal"
            data-delay="4"
          >
            <Link href="/about">
              Learn More About Us
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ───────── global styles ───────── */}
      <style jsx global>{`
        @keyframes pulseDNA {
          0%,
          100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.3);
            opacity: 0.7;
          }
        }

        @keyframes float {
          0% {
            transform: translateY(0) translateX(0);
          }
          25% {
            transform: translateY(-10px) translateX(10px);
          }
          50% {
            transform: translateY(0) translateX(20px);
          }
          75% {
            transform: translateY(10px) translateX(10px);
          }
          100% {
            transform: translateY(0) translateX(0);
          }
        }

        /* typing indicator */
        .typing-dots {
          display: flex;
          gap: 4px;
        }
        .typing-dots div {
          width: 6px;
          height: 6px;
          background-color: #21306F;
          border-radius: 50%;
          animation: typingAnimation 1.4s infinite ease-in-out;
        }
        .typing-dots div:nth-child(1) {
          animation-delay: 0s;
        }
        .typing-dots div:nth-child(2) {
          animation-delay: 0.2s;
        }
        .typing-dots div:nth-child(3) {
          animation-delay: 0.4s;
        }
        @keyframes typingAnimation {
          0%,
          60%,
          100% {
            transform: translateY(0);
          }
          30% {
            transform: translateY(-4px);
          }
        }

        /* ───────── Reveal-on-scroll utility ───────── */
        .reveal {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.6s ease, transform 0.6s ease;
        }
        .reveal.active {
          opacity: 1;
          transform: translateY(0);
        }
        .reveal[data-delay="1"] {
          transition-delay: 0.1s;
        }
        .reveal[data-delay="2"] {
          transition-delay: 0.2s;
        }
        .reveal[data-delay="3"] {
          transition-delay: 0.3s;
        }
        .reveal[data-delay="4"] {
          transition-delay: 0.4s;
        }
      `}</style>
    </div>
  );
}