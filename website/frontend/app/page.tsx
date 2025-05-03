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
  BookOpen
} from "lucide-react";

export default function Home() {
  // Component state
  const [isClient, setIsClient] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [particles, setParticles] = useState([]);
  const [hasScrolled, setHasScrolled] = useState(false);
  
  const sections = ["home", "documentation", "chatbot", "upload", "about"];
  const sectionRefs = useRef([]);
  const scrollTimeoutRef = useRef(null);

  useEffect(() => {
    setIsClient(true);

    // Generate particles with colors that match the brand
    setParticles(Array.from({ length: 50 }, (_, i) => ({
      id: i,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      size: `${Math.random() * 6 + 1}px`,
      opacity: Math.random() * 0.7 + 0.3,
      animationDuration: `${Math.random() * 10 + 10}s`,
      color: [
        "#373C7B", // navy blue
        "#5BB080", // mint green
        "#FF7E8B", // coral pink
        "#F2CC4D"  // gold yellow
      ][Math.floor(Math.random() * 4)]
    })));
  }, []);

  useEffect(() => {
    if (!isClient) return;

    sectionRefs.current = sectionRefs.current.slice(0, sections.length);

    const handleScroll = () => {
      if (isScrolling) return;

      if (!hasScrolled && window.scrollY > 0) {
        setHasScrolled(true);
      }

      const pageYOffset = window.scrollY;
      const windowHeight = window.innerHeight;
      let newActiveSection = 0;
      
      sectionRefs.current.forEach((ref, index) => {
        if (!ref) return;
        const sectionTop = ref.offsetTop;
        const sectionBottom = sectionTop + ref.offsetHeight;
        
        if (pageYOffset >= sectionTop - windowHeight * 0.3 && 
            pageYOffset < sectionBottom - windowHeight * 0.3) {
          newActiveSection = index;
        }
      });
      
      if (newActiveSection !== activeSection) {
        setActiveSection(newActiveSection);
      }
      
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      
      scrollTimeoutRef.current = setTimeout(() => {
        const closestSection = findClosestSection(pageYOffset);
        if (closestSection !== null && closestSection !== activeSection) {
          initiateScrollToSection(closestSection);
        }
      }, 100);
    };

    const findClosestSection = (scrollY) => {
      let closestSection = null;
      let minDistance = Infinity;
      
      sectionRefs.current.forEach((ref, index) => {
        if (!ref) return;
        const distance = Math.abs(ref.offsetTop - scrollY);
        if (distance < minDistance) {
          minDistance = distance;
          closestSection = index;
        }
      });
      
      return closestSection;
    };

    const handleWheel = (e) => {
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

    const handleKeyDown = (e) => {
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
        if (ref) {
          ref.style.minHeight = `${window.innerHeight}px`;
        }
      });
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isClient]);

  useEffect(() => {
    if (!isClient) return;
    
    const hideNavbarEvent = new CustomEvent('hideNavbar', { 
      detail: { hidden: hasScrolled } 
    });
    
    window.dispatchEvent(hideNavbarEvent);
  }, [hasScrolled, isClient]);

  const initiateScrollToSection = (index) => {
    setIsScrolling(true);
    document.body.classList.add('is-scrolling');
    scrollToSection(index);
    
    setTimeout(() => {
      setIsScrolling(false);
      document.body.classList.remove('is-scrolling');
    }, 1000);
  };

  const scrollToSection = (index) => {
    if (!sectionRefs.current[index]) return;
    
    sectionRefs.current[index].scrollIntoView({ behavior: "smooth" });
    setActiveSection(index);
    
    if (!hasScrolled && index > 0) {
      setHasScrolled(true);
    }
  };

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
                backgroundColor: "#FF7E8B",
                animation: `pulseDNA 1.5s infinite ${i * 0.1}s`
              }}
            />
            <div 
              className="absolute h-2 w-2 rounded-full"
              style={{
                right: `${50 + 30 * Math.cos(i * 0.6)}%`,
                top: `${i * 10}%`,
                backgroundColor: "#373C7B",
                animation: `pulseDNA 1.5s infinite ${i * 0.1 + 0.2}s`
              }}
            />
            {i % 2 === 0 && (
              <div 
                className="absolute h-0.5"
                style={{
                  width: `${60 - 60 * Math.abs(Math.cos(i * 0.6))}%`,
                  left: `${20 + 30 * Math.cos(i * 0.6)}%`,
                  top: `${i * 10 + 1}%`,
                  backgroundColor: "#F2CC4D",
                }}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  if (!isClient) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="snap-mandatory snap-y overflow-x-hidden">
      {/* Navigation dots */}
      <div className="fixed right-6 top-1/2 transform -translate-y-1/2 z-50">
        <div className="flex flex-col space-y-4">
          {sections.map((_, index) => (
            <button
              key={index}
              onClick={() => initiateScrollToSection(index)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                activeSection === index 
                  ? "bg-[#373C7B] scale-125"
                  : "bg-gray-300 dark:bg-gray-600 hover:bg-[#5BB080] dark:hover:bg-[#5BB080]"
              }`}
              aria-label={`Scroll to ${sections[index]} section`}
            />
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <section 
        ref={el => sectionRefs.current[0] = el}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 text-center relative overflow-hidden"
      >
        <div className="max-w-3xl space-y-4 z-10">
          <DNAHelix />
          <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl text-[#373C7B]">
            Advanced Cancer Prediction Platform
          </h1>
          <p className="mx-auto max-w-[600px] text-muted-foreground md:text-lg">
            Unlock the secrets of genetic data with our powerful AI-driven analysis tools. Upload your data, chat with our
            model, and gain valuable insights.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Button 
              asChild 
              size="default"
              className="bg-[#373C7B] hover:bg-[#2A2E5E] text-white"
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
              className="border-[#5BB080] text-[#5BB080] hover:bg-[#5BB080]/10"
            >
              <Link href="/chatbot">
                Try the Chatbot
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="absolute bottom-10 w-full flex justify-center">
          <button 
            onClick={() => initiateScrollToSection(1)}
            className="text-muted-foreground hover:text-[#373C7B] transition-colors duration-300 flex flex-col items-center"
          >
            <span className="mb-2">Explore More</span>
            <ChevronDown className="animate-bounce h-6 w-6" />
          </button>
        </div>

        <div className="absolute inset-0 -z-10 opacity-20">
          {particles.map(particle => (
            <div
              key={particle.id}
              className="absolute rounded-full"
              style={{
                top: particle.top,
                left: particle.left,
                width: particle.size,
                height: particle.size,
                backgroundColor: particle.color,
                opacity: particle.opacity,
                animation: `float ${particle.animationDuration} linear infinite`
              }}
            />
          ))}
        </div>
      </section>

      {/* Documentation Section */}
      <section 
        ref={el => sectionRefs.current[1] = el}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-white to-[#E9F7F1] dark:from-gray-950 dark:to-[#1E3A2D]"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2">
            <div className="bg-[#373C7B]/10 p-3 rounded-full">
              <BookOpen className="h-10 w-10 text-[#373C7B]" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-[#373C7B]">Comprehensive Documentation</h2>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Our detailed documentation guides you through every aspect of the cancer prediction platform.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6">
            {[
              {
                title: "Getting Started",
                icon: <FileText className="h-6 w-6 text-[#373C7B]" />,
                description: "Learn the basics and set up your account."
              },
              {
                title: "API Reference",
                icon: <Database className="h-6 w-6 text-[#373C7B]" />,
                description: "Integrate our tools into your systems."
              },
              {
                title: "Tutorials",
                icon: <BookOpen className="h-6 w-6 text-[#373C7B]" />,
                description: "Step-by-step guides for common use cases."
              },
            ].map((item, index) => (
              <div key={index} className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-[#5BB080]/20 dark:border-gray-700">
                <div className="flex justify-center mb-2">
                  {item.icon}
                </div>
                <h3 className="text-base font-bold mb-1 text-[#373C7B]">{item.title}</h3>
                <p className="text-xs text-muted-foreground mb-2">{item.description}</p>
                <Button variant="ghost" className="text-[#5BB080] hover:text-[#5BB080]/80 hover:bg-[#5BB080]/10 p-0 text-sm">
                  Learn more →
                </Button>
              </div>
            ))}
          </div>

          <Button 
            asChild 
            size="default"
            className="bg-[#373C7B] hover:bg-[#2A2E5E] text-white mt-6"
          >
            <Link href="/documentation">
              Explore Documentation
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Chatbot Section */}
      <section 
        ref={el => sectionRefs.current[2] = el}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-[#E9F7F1] to-white dark:from-[#1E3A2D] dark:to-gray-950"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2">
            <div className="bg-[#5BB080]/20 p-3 rounded-full">
              <MessageSquare className="h-10 w-10 text-[#5BB080]" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-[#373C7B]">AI-Powered Chatbot</h2>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Interact with our advanced AI assistant to analyze genomic data and answer your research questions.
          </p>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-[#5BB080]/20 dark:border-gray-700 p-3 mt-5 max-w-xl mx-auto">
            <div className="flex flex-col space-y-2 max-h-48 overflow-y-auto" id="chat-messages">
              {/* Messages will be added automatically */}
            </div>
            
            <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Try the full chatbot to ask questions..." 
                  className="flex-1 px-3 py-1 text-sm rounded-md border border-[#5BB080]/30 dark:border-gray-600 bg-transparent focus:outline-none focus:ring-1 focus:ring-[#5BB080]"
                  disabled
                />
                <Button 
                  size="sm" 
                  className="text-xs py-1 px-2 bg-[#5BB080] hover:bg-[#4A9A6F] text-white"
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
            className="bg-[#5BB080] hover:bg-[#4A9A6F] text-white mt-5"
          >
            <Link href="/chatbot">
              Try the Chatbot
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <script dangerouslySetInnerHTML={{
          __html: `
            function addMessage(text, sender, simulateTyping = false) {
              const messagesContainer = document.getElementById('chat-messages');
              
              if (simulateTyping) {
                const typingIndicator = document.createElement('div');
                typingIndicator.className = 'bg-[#373C7B]/10 rounded-lg p-2 mr-auto max-w-[80%] flex items-center';
                typingIndicator.innerHTML = '<div class="typing-dots"><div></div><div></div><div></div></div>';
                messagesContainer.appendChild(typingIndicator);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
                
                let i = 0;
                const typingInterval = setInterval(() => {
                  if (i < text.length) {
                    if (typingIndicator.querySelector('.typing-dots')) {
                      typingIndicator.removeChild(typingIndicator.querySelector('.typing-dots'));
                      typingIndicator.innerHTML = '<p class="text-xs text-left">' + text.substring(0, i + 1) + '</p>';
                    } else {
                      typingIndicator.querySelector('p').textContent = text.substring(0, i + 1);
                    }
                    i++;
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                  } else {
                    clearInterval(typingInterval);
                  }
                }, 30);
              } else {
                const messageDiv = document.createElement('div');
                messageDiv.className = sender === 'user' 
                  ? 'bg-gray-100 dark:bg-gray-700 rounded-lg p-2 ml-auto max-w-[80%]'
                  : 'bg-[#373C7B]/10 rounded-lg p-2 mr-auto max-w-[80%]';
                messageDiv.innerHTML = '<p class="text-xs text-left">' + text + '</p>';
                messagesContainer.appendChild(messageDiv);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
              }
            }

            function startDemoConversation() {
              // Clear any existing messages
              document.getElementById('chat-messages').innerHTML = '';
              
              const conversation = [
                {
                  sender: 'user',
                  text: "Can you explain how genetic mutations contribute to cancer development?",
                  delay: 500
                },
                {
                  sender: 'ai',
                  text: "Genetic mutations alter the normal function of genes that control cell growth and division. Key types include:\n- Oncogene activation (accelerates growth)\n- Tumor suppressor inactivation (removes controls)\n- DNA repair gene mutations (allows mutations to accumulate)",
                  typing: true,
                  delay: 1000
                },
                {
                  sender: 'user',
                  text: "What specific markers does your model look for in breast cancer?",
                  delay: 3000
                },
                {
                  sender: 'ai',
                  text: "Our breast cancer analysis examines several key genetic markers including:\n- BRCA1/BRCA2 mutations\n- HER2 amplification status\n- Hormone receptor expression (ER/PR)\n- PIK3CA mutations\n- TP53 mutations",
                  typing: true,
                  delay: 1000
                },
                {
                  sender: 'user',
                  text: "How accurate is your prediction model?",
                  delay: 4000
                },
                {
                  sender: 'ai',
                  text: "Our deep learning model achieves 96.8% accuracy in clinical validation studies, with a false positive rate of just 2.3%. It analyzes over 500 biomarkers simultaneously for comprehensive risk assessment.",
                  typing: true,
                  delay: 1000
                }
              ];

              let currentIndex = 0;
              function playNextMessage() {
                if (currentIndex < conversation.length) {
                  const msg = conversation[currentIndex];
                  setTimeout(() => {
                    addMessage(msg.text, msg.sender, msg.typing);
                    currentIndex++;
                    playNextMessage();
                  }, msg.delay);
                }
              }

              playNextMessage();
            }

            // Start conversation when section is visible
            const observer = new IntersectionObserver((entries) => {
              entries.forEach(entry => {
                if (entry.isIntersecting) {
                  startDemoConversation();
                  // Only trigger once
                  observer.unobserve(entry.target);
                }
              });
            }, { threshold: 0.5 });

            observer.observe(document.querySelector('section:nth-child(3)'));
          `
        }} />
      </section>

      {/* Upload Section */}
      <section 
        ref={el => sectionRefs.current[3] = el}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-white to-[#E9F7F1] dark:from-gray-950 dark:to-[#1E3A2D]"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2">
            <div className="bg-[#FF7E8B]/10 p-3 rounded-full">
              <Upload className="h-10 w-10 text-[#FF7E8B]" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-[#373C7B]">Upload and Analyze</h2>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Securely upload genetic data for advanced analysis with data privacy.
          </p>

          <div className="border-2 border-dashed border-[#5BB080]/30 dark:border-gray-700 rounded-xl p-4 text-center hover:border-[#5BB080] hover:bg-[#5BB080]/5 transition-colors max-w-xl mx-auto mt-5">
            <Upload className="h-8 w-8 mx-auto text-gray-400 dark:text-gray-500 mb-3" />
            <h3 className="text-base font-medium mb-1 text-[#373C7B]">Drag and drop your files</h3>
            <p className="text-muted-foreground text-sm mb-3">or</p>
            <Button 
              size="sm" 
              className="relative bg-[#FF7E8B] hover:bg-[#E06A76] text-white"
            >
              Browse Files
              <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" />
            </Button>
            <p className="text-xs text-muted-foreground mt-3">
              Supported formats: FASTQ, BAM, VCF
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                title: "Secure Transfer",
                description: "End-to-end encryption keeps your data private."
              },
              {
                title: "Fast Processing",
                description: "Advanced algorithms analyze your data efficiently."
              },
              {
                title: "Detailed Reports",
                description: "Receive comprehensive reports with insights."
              }
            ].map((feature, index) => (
              <div key={index} className="p-2">
                <h3 className="text-base font-medium mb-1 text-[#373C7B]">{feature.title}</h3>
                <p className="text-xs text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>

          <Button 
            asChild 
            size="default"
            className="bg-[#FF7E8B] hover:bg-[#E06A76] text-white mt-5"
          >
            <Link href="/upload">
              Start Uploading
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* About Section */}
      <section 
        ref={el => sectionRefs.current[4] = el}
        className="snap-start min-h-screen h-[100dvh] flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-[#E9F7F1] to-white dark:from-[#1E3A2D] dark:to-gray-950"
      >
        <div className="max-w-3xl w-full text-center space-y-4">
          <div className="flex justify-center mb-2">
            <div className="bg-[#F2CC4D]/20 p-3 rounded-full">
              <Users className="h-10 w-10 text-[#F2CC4D]" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-[#373C7B]">About Our Platform</h2>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Our team built this platform to revolutionize cancer prediction and treatment.
          </p>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-md border border-[#5BB080]/20 dark:border-gray-700">
              <h3 className="text-lg font-bold mb-1 text-[#373C7B]">Our Mission</h3>
              <p className="text-xs text-muted-foreground">
                We're dedicated to democratizing access to advanced cancer prediction technologies. By combining cutting-edge AI with genomic analysis, we aim to enable earlier detection and more personalized treatment approaches.
              </p>
              <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                <h4 className="font-medium mb-1 text-xs text-[#5BB080]">Key Goals:</h4>
                <ul className="space-y-1 text-xs text-muted-foreground text-left list-disc pl-5">
                  <li>Improve early detection rates by 40%</li>
                  <li>Reduce false positives through AI analysis</li>
                </ul>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-md border border-[#5BB080]/20 dark:border-gray-700">
              <h3 className="text-lg font-bold mb-1 text-[#373C7B]">Technology</h3>
              <p className="text-xs text-muted-foreground">
                Our platform leverages state-of-the-art machine learning algorithms trained on one of the largest curated cancer genomics datasets available.
              </p>
              <div className="mt-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                <h4 className="font-medium mb-1 text-xs text-[#5BB080]">Technical Highlights:</h4>
                <ul className="space-y-1 text-xs text-muted-foreground text-left list-disc pl-5">
                  <li>Deep learning models with 96.8% accuracy</li>
                  <li>Analysis of 500+ biomarkers simultaneously</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { value: "10K+", label: "Genomes Analyzed" },
              { value: "98.3%", label: "Accuracy Rate" },
              { value: "150+", label: "Research Partners" },
              { value: "24/7", label: "AI Support" }
            ].map((stat, index) => (
              <div key={index} className="p-2">
                <div className="text-xl font-bold text-[#FF7E8B] mb-1">{stat.value}</div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>

          <Button 
            asChild 
            size="default"
            className="bg-[#F2CC4D] hover:bg-[#E5BE3D] text-[#373C7B] font-medium mt-5"
          >
            <Link href="/about">
              Learn More About Us
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <style jsx global>{`
        @keyframes pulseDNA {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3); opacity: 0.7; }
        }
        
        @keyframes float {
          0% { transform: translateY(0) translateX(0); }
          25% { transform: translateY(-10px) translateX(10px); }
          50% { transform: translateY(0) translateX(20px); }
          75% { transform: translateY(10px) translateX(10px); }
          100% { transform: translateY(0) translateX(0); }
        }

        .typing-dots {
            display: flex;
            gap: 4px;
          }
          .typing-dots div {
            width: 6px;
            height: 6px;
            background-color: #373C7B;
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
            0%, 60%, 100% { transform: translateY(0); }
            30% { transform: translateY(-4px); }
          }
      `}</style>
    </div>
  );
}