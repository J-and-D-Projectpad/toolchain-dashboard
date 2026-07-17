// =============================================================================
// src/data/pawcamSampleData.js
// Beispieldaten für alle 7 Tools, rund um das fiktive Startup "PawCam".
//
// WICHTIG: type/subType werden aus DOC_TYPES importiert (nicht hart codiert!),
// damit diese Datei automatisch korrekt bleibt, egal wie DOC_TYPES aktuell
// berechnet wird (siehe setupDocPouch.js).
//
// Die Daten sind bewusst als DURCHGEHENDE TOOLCHAIN aufgebaut:
//   PESTEL  → liefert externe Faktoren
//   SWOT    → übernimmt PESTEL-Faktoren wörtlich als Chancen/Risiken
//   TOWS    → leitet Strategien aus konkreten SWOT-Kombinationen ab
//   Scoring → bewertet die TOWS-Strategien als Alternativen
//   SysConsens → lässt das Team über die zwei besten Scoring-Optionen abstimmen
// Vision/Mission/Values und DistanceCore liefern den normativen/strategischen
// Rahmen, sind aber nicht Teil der linearen Verkettung.
// =============================================================================

import { DOC_TYPES } from '../services/setupDocPouch.js'

export const pawcamSamples = [

    // ─────────────────────────────────────────────────────────────
    // 1) VISION, MISSION & VALUES (normativer Rahmen)
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – Vision, Mission & Values",
        type: DOC_TYPES.VISION_MISSION_VALUES.type,
        subType: DOC_TYPES.VISION_MISSION_VALUES.subType,
        content: {
            company: "PawCam Ltd",
            vision: "A world where every dog owner can feel present — even when they're away.",
            mission: "PawCam connects dog owners with their pets through AI-powered live streaming and smart collar technology, delivered through certified dog-sitting facilities.",
            values: [
                {
                    issue: "Animal Welfare",
                    goals: [
                        {
                            goal: "Ensure physical and emotional wellbeing of every dog in care",
                            activities: [
                                {
                                    activity: "Daily welfare checks by certified staff",
                                    norms: [
                                        "100% of dogs checked twice daily by end of Q1 2025",
                                        "Zero welfare incidents reported per quarter"
                                    ]
                                },
                                {
                                    activity: "Maximum group size limits per dog-sitter",
                                    norms: [
                                        "Max. 6 dogs per sitter at all times",
                                        "Compliance audited monthly"
                                    ]
                                }
                            ]
                        },
                        {
                            goal: "Provide certified, professional care at every location",
                            activities: [
                                {
                                    activity: "Annual certification programme for all partner dog-sitters",
                                    norms: [
                                        "100% of partners certified before onboarding",
                                        "Re-certification every 12 months"
                                    ]
                                }
                            ]
                        }
                    ]
                },
                {
                    issue: "Radical Transparency",
                    goals: [
                        {
                            goal: "Give owners real-time visibility into their dog's experience",
                            activities: [
                                {
                                    activity: "AI-powered live stream available 24/7 via app",
                                    norms: [
                                        "99.5% uptime SLA per month",
                                        "Max. 3 second stream latency at all times"
                                    ]
                                },
                                {
                                    activity: "Automatic activity report sent after every care session",
                                    norms: [
                                        "Report delivered within 1 hour of session end",
                                        "Minimum 5 data points per report (activity, location, playtime, highlights, notes)"
                                    ]
                                }
                            ]
                        }
                    ]
                },
                {
                    issue: "Privacy by Design",
                    goals: [
                        {
                            goal: "Protect the privacy of all people captured on camera",
                            activities: [
                                {
                                    activity: "Real-time AI anonymisation of all human faces before streaming",
                                    norms: [
                                        "100% of frames processed before delivery to owner",
                                        "Annual GDPR compliance audit passed"
                                    ]
                                },
                                {
                                    activity: "No storage of identifiable human footage",
                                    norms: [
                                        "Raw footage deleted within 24 hours",
                                        "Zero data breach incidents per year"
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 2) PESTEL – Ausgangspunkt der Toolchain
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – PESTEL Analysis",
        type: DOC_TYPES.PESTEL.type,
        subType: DOC_TYPES.PESTEL.subType,
        content: {
            title: "PawCam PESTEL Analysis",
            political: [
                "GDPR compliance required for video data processing in EU",
                "Animal welfare regulations vary by Swiss canton"
            ],
            economic: [
                "Premium pet spending growing 8% annually in Switzerland",
                "High disposable income among Swiss target customers"
            ],
            social: [
                "Pet humanisation trend: dogs treated as family members",
                "Increasing dual-income households — more need for dog care"
            ],
            technological: [
                "AI image recognition now mature enough for real-time use",
                "5G enables reliable low-latency video streaming"
            ],
            environmental: [
                "Battery waste from smart collars requires disposal strategy"
            ],
            legal: [
                "GDPR Article 9 applies to biometric data (dog and face recognition)",
                "Product liability risk for hardware malfunctions during care"
            ]
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 3) SWOT – übernimmt PESTEL-Faktoren wörtlich
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – SWOT Analysis",
        type: DOC_TYPES.SWOT.type,
        subType: DOC_TYPES.SWOT.subType,
        content: {
            title: "PawCam SWOT Analysis",
            strengths: [
                "Unique AI-powered dog recognition technology",
                "Smart collar with camera, Bluetooth and speaker in one device",
                "Privacy by design — real-time anonymisation of people on camera"
            ],
            weaknesses: [
                "High hardware costs for collar production",
                "Dependence on certified dog-sitter partners"
            ],
            opportunities: [
                "Premium pet spending growing 8% annually in Switzerland (PESTEL: Economic)",
                "Pet humanisation trend: dogs treated as family members (PESTEL: Social)",
                "AI image recognition now mature enough for real-time use (PESTEL: Technological)"
            ],
            threats: [
                "GDPR Article 9 applies to biometric data (dog and face recognition) (PESTEL: Legal)",
                "Product liability risk for hardware malfunctions during care (PESTEL: Legal)"
            ]
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 4) TOWS – Strategien aus konkreten S/W/O/T-Kombinationen
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – TOWS Strategies",
        type: DOC_TYPES.TOWS.type,
        subType: DOC_TYPES.TOWS.subType,
        content: {
            title: "PawCam TOWS Strategy Matrix",
            so_strategies: [
                "SO1: Use AI recognition strength (S) to capture the growing premium pet market (O) before large competitors enter",
                "SO2: Leverage privacy-by-design (S) to market directly into the pet-humanisation trend (O) as 'the trustworthy pet cam'"
            ],
            st_strategies: [
                "ST1: Use privacy-by-design strength (S) to pre-empt GDPR biometric-data risk (T) — turn compliance into a selling point",
                "ST2: Use certified-partner network (S) to reduce hardware liability exposure (T) through contractual quality standards"
            ],
            wo_strategies: [
                "WO1: Use growing market demand (O) to attract VC funding and reduce hardware cost (W) through scale"
            ],
            wt_strategies: [
                "WT1: Diversify dog-sitter partner base (reduce W) to limit product-liability exposure per partner (T)"
            ]
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 5) SCORING – bewertet die TOWS-Strategien als Alternativen
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – Scoring Model (TOWS-Strategien priorisieren)",
        type: DOC_TYPES.SCORING.type,
        subType: DOC_TYPES.SCORING.subType,
        content: {
            title: "PawCam Strategy Prioritisation Scoring",
            alternatives: [
                "SO1: Capture premium market via AI strength before competitors",
                "SO2: Market privacy-by-design into pet-humanisation trend",
                "ST1: Turn GDPR compliance into a selling point",
                "WO1: Attract VC funding to scale down hardware cost"
            ],
            criteria: [
                "Erwarteter Umsatzeffekt",
                "Umsetzbarkeit in 6 Monaten",
                "Wettbewerbsvorteil-Dauer",
                "Risiko (invertiert: hoch = wenig Risiko)"
            ],
            scores: [
                "9,7,8,7",
                "8,8,9,9",
                "6,9,7,8",
                "7,5,6,5"
            ]
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 6) SYSCONSENS – Team entscheidet zwischen den Top-2-Alternativen
    //    aus dem Scoring (SO2 hat den höchsten Gesamtscore: 34)
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – SysConsens (Strategie-Entscheidung)",
        type: DOC_TYPES.SYS_CONSENS.type,
        subType: DOC_TYPES.SYS_CONSENS.subType,
        content: {
            title: "PawCam Strategy Decision – Systemic Consensus",
            question: "Welche der zwei bestbewerteten Strategien (aus Scoring) setzen wir als Erstes um?",
            options: [
                "SO2: Privacy-by-design als Verkaufsargument im Pet-Humanisation-Trend positionieren",
                "SO1: Premium-Markt mit KI-Stärke besetzen, bevor Konkurrenz eintritt"
            ],
            participants: [
                "CEO",
                "Head of Product",
                "Head of Marketing",
                "Head of Legal"
            ],
            votes: [
                "1,3",
                "2,2",
                "0,4",
                "1,2"
            ]
        }
    },

    // ─────────────────────────────────────────────────────────────
    // 7) DISTANCE FROM CORE (strategischer Rahmen, nicht linear verkettet)
    // ─────────────────────────────────────────────────────────────
    {
        title: "PawCam – Distance from Core",
        type: DOC_TYPES.DISTANCE_CORE.type,
        subType: DOC_TYPES.DISTANCE_CORE.subType,
        content: {
            title: "PawCam Distance-from-Core Analysis",
            customerSegments: "CORE: Zurich urban dog owners aged 30-50, dual income, premium lifestyle. ADJACENT: Cat owners at pet hotels. DISTANT: Rural dog owners, commercial kennels.",
            products: "CORE: Smart collar + AI live stream for dog-sitting. ADJACENT: Activity tracker + health monitoring collar. DISTANT: General IoT pet products without care integration.",
            geographies: "CORE: Zurich city (Kreis 1-6). ADJACENT: Swiss metropolitan areas (Geneva, Basel, Bern). DISTANT: DACH region, international expansion.",
            capabilities: "CORE: AI dog recognition, IoT collar hardware, live video streaming. ADJACENT: Biometric health sensing, veterinary data integration. DISTANT: General AI surveillance technology.",
            verticalIntegration: "CORE: Software platform + hardware design + partner network. ADJACENT: Own dog-sitting facilities. DISTANT: Full vertical integration with own collar manufacturing.",
            channels: "CORE: Direct digital (app, website), dog-sitter partner referrals. ADJACENT: Pet insurance partnerships. DISTANT: Retail hardware distribution."
        }
    },
]
