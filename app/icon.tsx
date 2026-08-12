import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  const skin = "#8D5524";
  const hairColor = "#1A1A2E";
  const clothing = "#FF6B9D";
  const lips = "#e74c6f";
  const bg = "#7C3AED";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: bg,
          borderRadius: 12,
        }}
      >
        {/* Bobbetje face icon */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {/* Afro */}
          <div
            style={{
              width: 48,
              height: 42,
              borderRadius: "50%",
              backgroundColor: hairColor,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
            }}
          >
            {/* Face */}
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                backgroundColor: skin,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: -6,
              }}
            >
              {/* Eyes */}
              <div style={{ display: "flex", gap: 6, marginTop: -2 }}>
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    backgroundColor: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: 3,
                      height: 3,
                      borderRadius: "50%",
                      backgroundColor: hairColor,
                      display: "flex",
                    }}
                  />
                </div>
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    backgroundColor: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: 3,
                      height: 3,
                      borderRadius: "50%",
                      backgroundColor: hairColor,
                      display: "flex",
                    }}
                  />
                </div>
              </div>
              {/* Lips */}
              <div
                style={{
                  width: 8,
                  height: 4,
                  borderRadius: "50%",
                  backgroundColor: lips,
                  marginTop: 3,
                  display: "flex",
                }}
              />
            </div>
          </div>
          {/* Tiny body hint */}
          <div
            style={{
              width: 20,
              height: 8,
              borderRadius: "4px 4px 0 0",
              backgroundColor: clothing,
              marginTop: -2,
              display: "flex",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
