import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const alt = "Bobbetjes — Hét AI-Softwarebedrijf in 8-Bit Stijl";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OGImage() {
  const skin = "#8D5524";
  const hairColor = "#1A1A2E";
  const clothing = "#FF6B9D";
  const lips = "#e74c6f";
  const eyeWhite = "#FFFFFF";
  const pupil = "#1A1A2E";
  const cheek = "rgba(141, 85, 36, 0.4)";
  const earringGold = "#F59E0B";
  const glowPurple = "#7C3AED";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFCF5",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top border */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            backgroundColor: glowPurple,
            display: "flex",
          }}
        />
        {/* Bottom border */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 8,
            backgroundColor: clothing,
            display: "flex",
          }}
        />

        {/* Left section: Bobbetje character */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginRight: 80,
            position: "relative",
          }}
        >
          {/* Glow outline */}
          <div
            style={{
              position: "absolute",
              top: 20,
              width: 260,
              height: 340,
              borderRadius: "50%",
              border: `4px solid ${glowPurple}`,
              opacity: 0.3,
              display: "flex",
            }}
          />

          {/* Afro hair */}
          <div
            style={{
              width: 200,
              height: 180,
              borderRadius: "50%",
              backgroundColor: hairColor,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              position: "relative",
              zIndex: 1,
            }}
          >
            {/* Hair shine highlight */}
            <div
              style={{
                position: "absolute",
                top: 30,
                left: 55,
                width: 40,
                height: 20,
                borderRadius: "50%",
                backgroundColor: "rgba(255,255,255,0.08)",
                display: "flex",
              }}
            />

            {/* Head */}
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: "50%",
                backgroundColor: skin,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: -20,
                position: "relative",
              }}
            >
              {/* Left cheek */}
              <div
                style={{
                  position: "absolute",
                  left: 12,
                  top: 52,
                  width: 22,
                  height: 16,
                  borderRadius: "50%",
                  backgroundColor: cheek,
                  display: "flex",
                }}
              />
              {/* Right cheek */}
              <div
                style={{
                  position: "absolute",
                  right: 12,
                  top: 52,
                  width: 22,
                  height: 16,
                  borderRadius: "50%",
                  backgroundColor: cheek,
                  display: "flex",
                }}
              />

              {/* Eyes row */}
              <div
                style={{
                  display: "flex",
                  gap: 22,
                  marginTop: -6,
                }}
              >
                {/* Left eye */}
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    backgroundColor: eyeWhite,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: pupil,
                      display: "flex",
                    }}
                  />
                  {/* Eyelash */}
                  <div
                    style={{
                      position: "absolute",
                      top: -3,
                      right: 2,
                      width: 8,
                      height: 3,
                      backgroundColor: hairColor,
                      borderRadius: 2,
                      display: "flex",
                    }}
                  />
                </div>
                {/* Right eye */}
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    backgroundColor: eyeWhite,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: pupil,
                      display: "flex",
                    }}
                  />
                  {/* Eyelash */}
                  <div
                    style={{
                      position: "absolute",
                      top: -3,
                      left: 2,
                      width: 8,
                      height: 3,
                      backgroundColor: hairColor,
                      borderRadius: 2,
                      display: "flex",
                    }}
                  />
                </div>
              </div>

              {/* Lips */}
              <div
                style={{
                  width: 28,
                  height: 14,
                  borderRadius: "50%",
                  backgroundColor: lips,
                  marginTop: 10,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* Lip shine */}
                <div
                  style={{
                    width: 10,
                    height: 5,
                    borderRadius: "50%",
                    backgroundColor: "rgba(255,255,255,0.3)",
                    marginTop: -3,
                    display: "flex",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Earrings */}
          <div
            style={{
              position: "absolute",
              top: 132,
              left: 18,
              width: 14,
              height: 18,
              borderRadius: "50%",
              border: `3px solid ${earringGold}`,
              display: "flex",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 132,
              right: 18,
              width: 14,
              height: 18,
              borderRadius: "50%",
              border: `3px solid ${earringGold}`,
              display: "flex",
            }}
          />

          {/* Body section */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              marginTop: -10,
              position: "relative",
            }}
          >
            {/* Arms */}
            <div
              style={{
                position: "absolute",
                left: -24,
                top: 8,
                width: 40,
                height: 70,
                borderRadius: "50%",
                backgroundColor: skin,
                display: "flex",
              }}
            />
            <div
              style={{
                position: "absolute",
                right: -24,
                top: 8,
                width: 40,
                height: 70,
                borderRadius: "50%",
                backgroundColor: skin,
                display: "flex",
              }}
            />

            {/* Bust / upper torso */}
            <div
              style={{
                width: 140,
                height: 80,
                borderRadius: "50%",
                backgroundColor: clothing,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 2,
              }}
            >
              {/* Bust definition */}
              <div style={{ display: "flex", gap: 4 }}>
                <div
                  style={{
                    width: 56,
                    height: 46,
                    borderRadius: "50%",
                    backgroundColor: clothing,
                    border: "1px solid rgba(0,0,0,0.06)",
                    display: "flex",
                  }}
                />
                <div
                  style={{
                    width: 56,
                    height: 46,
                    borderRadius: "50%",
                    backgroundColor: clothing,
                    border: "1px solid rgba(0,0,0,0.06)",
                    display: "flex",
                  }}
                />
              </div>
            </div>

            {/* Waist */}
            <div
              style={{
                width: 90,
                height: 30,
                backgroundColor: clothing,
                marginTop: -14,
                zIndex: 2,
                display: "flex",
              }}
            />

            {/* Hips / skirt */}
            <div
              style={{
                width: 180,
                height: 100,
                borderRadius: "50%",
                backgroundColor: clothing,
                marginTop: -20,
                zIndex: 2,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
              }}
            >
              {/* Skirt ruffle */}
              <div
                style={{
                  width: 190,
                  height: 40,
                  borderRadius: "50%",
                  backgroundColor: clothing,
                  opacity: 0.8,
                  marginBottom: -8,
                  display: "flex",
                }}
              />
            </div>

            {/* Feet */}
            <div style={{ display: "flex", gap: 20, marginTop: -8, zIndex: 3 }}>
              <div
                style={{
                  width: 34,
                  height: 18,
                  borderRadius: "50%",
                  backgroundColor: skin,
                  display: "flex",
                }}
              />
              <div
                style={{
                  width: 34,
                  height: 18,
                  borderRadius: "50%",
                  backgroundColor: skin,
                  display: "flex",
                }}
              />
            </div>
          </div>

          {/* Mood emoji */}
          <div
            style={{
              position: "absolute",
              top: -8,
              fontSize: 36,
              display: "flex",
            }}
          >
            😊
          </div>

          {/* Name label */}
          <div
            style={{
              marginTop: 8,
              fontSize: 20,
              color: "#333",
              fontWeight: 600,
              display: "flex",
            }}
          >
            Bobbette
          </div>

          {/* Star rating */}
          <div
            style={{
              display: "flex",
              gap: 4,
              marginTop: 4,
            }}
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} style={{ fontSize: 16, color: earringGold }}>
                ★
              </span>
            ))}
          </div>
        </div>

        {/* Right section: Text content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            maxWidth: 600,
          }}
        >
          {/* Stars row */}
          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            <span style={{ fontSize: 24, color: earringGold }}>★</span>
            <span style={{ fontSize: 18, color: clothing }}>★</span>
            <span style={{ fontSize: 24, color: glowPurple }}>★</span>
          </div>

          {/* Title */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 24, color: glowPurple }}>★</span>
            <span
              style={{
                fontSize: 64,
                fontWeight: 900,
                color: glowPurple,
                letterSpacing: 4,
              }}
            >
              BOBBETJES
            </span>
            <span style={{ fontSize: 24, color: glowPurple }}>★</span>
          </div>

          {/* Subtitle */}
          <p
            style={{
              fontSize: 28,
              color: "#1a1a1a",
              fontWeight: 600,
              margin: 0,
              marginBottom: 20,
            }}
          >
            Hét AI-softwarebedrijf in 8-bit stijl
          </p>

          {/* Decorative stars */}
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            <span style={{ fontSize: 14, color: clothing }}>★</span>
            <span style={{ fontSize: 14, color: earringGold }}>★</span>
            <span style={{ fontSize: 14, color: "#22C55E" }}>★</span>
            <span style={{ fontSize: 14, color: "#3B82F6" }}>★</span>
            <span style={{ fontSize: 14, color: glowPurple }}>★</span>
          </div>

          {/* Description */}
          <div
            style={{
              display: "flex",
              border: "3px solid rgba(124, 58, 237, 0.2)",
              borderRadius: 8,
              backgroundColor: "rgba(124, 58, 237, 0.05)",
              padding: "16px 28px",
            }}
          >
            <p
              style={{
                fontSize: 22,
                color: "rgba(26, 26, 26, 0.7)",
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              Laat jouw software bouwen door het slimste AI-team!
              Geen account nodig — alles draait in je browser.
            </p>
          </div>

          {/* Domain badge */}
          <div
            style={{
              display: "flex",
              marginTop: 20,
              gap: 8,
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 18, color: glowPurple }}>★</span>
            <span
              style={{
                fontSize: 22,
                color: glowPurple,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              bobbetjes.nl
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
