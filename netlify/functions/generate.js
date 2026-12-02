


exports.handler = async function(event) {
  // Only allow POST requests
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is missing in Netlify.");
    }

    const data = JSON.parse(event.body || "{}");

    const {
      tool,
      topic,
      country,
      language,
      instructions,
      youtubeType
    } = data;

    if (!topic || typeof topic !== "string" || topic.length > 500) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Enter a valid topic (max 500 characters)." })
      };
    }

    const toolNames = {
      seo: "SEO Article Generator",
      keyword: "Keyword Research Assistant",
      meta: "SEO Meta Title and Description Generator",
      cpa: "CPA Marketing Assistant",
      social: "Social Media Content Generator",
      email: "Email Marketing Assistant",
      strategy: "Digital Marketing Strategy Assistant",
      youtube: "YouTube SEO and Content Assistant"
    };

    if (!toolNames[tool]) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid marketing tool." })
      };
    }

    const prompt = `
You are MarketingMate AI, a professional digital marketing assistant.

TOOL: ${toolNames[tool]}
TOPIC: ${topic}
TARGET COUNTRY: ${country || "Worldwide"}
OUTPUT LANGUAGE: ${language || "English"}
YOUTUBE CONTENT TYPE: ${youtubeType || "Not applicable"}
ADDITIONAL INSTRUCTIONS: ${instructions || "None"}

YOUR TASK:
Generate useful, original, detailed and professional marketing content.

Rules:
1. Follow the selected tool's purpose.
2. Adapt examples to the target country.
3. Use the requested output language.
4. Format the response with clear headings and lists.
5. Avoid fabricated statistics and unsupported claims.
6. For SEO, write naturally and avoid keyword stuffing.
7. For CPA, use ethical and transparent promotion methods.
8. For YouTube, provide relevant titles, descriptions, tags or scripts according to the selected content type.
9. Make the response practical and ready to edit or use.

Create the requested output now.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4096
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", result);
      return {
        statusCode: response.status === 429 ? 429 : 502,
        body: JSON.stringify({
          error: result.error?.message || "Gemini API request failed."
        })
      };
    }

    const output = result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!output) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({ output })
    };

  } catch (error) {
    console.error("MarketingMate error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message || "Something went wrong."
      })
    };
  }
};
