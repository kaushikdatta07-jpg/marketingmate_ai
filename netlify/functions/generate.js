exports.handler = async function (event) {
  // Only allow POST requests
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        error: "Method not allowed. Please use POST."
      })
    };
  }

  try {
    // Get Gemini API key from Netlify environment variables
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: "Gemini API key is missing. Please configure GEMINI_API_KEY in Netlify."
        })
      };
    }

    // Parse request body
    const body = JSON.parse(event.body || "{}");

    const {
      tool,
      topic,
      country,
      language,
      instructions,
      youtubeType
    } = body;

    // Available AI tools
    const toolNames = {
      seo: "SEO Article Generator",
      keyword: "Keyword Research",
      meta: "SEO Meta Generator",
      cpa: "CPA Marketing AI",
      social: "Social Media AI",
      email: "Email Marketing AI",
      strategy: "Marketing Strategy AI",
      youtube: "YouTube AI"
    };

    // Validate tool
    if (!toolNames[tool]) {
      return {
        statusCode: 400,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: "Invalid AI tool selected."
        })
      };
    }

    // Validate topic
    if (
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.length > 500
    ) {
      return {
        statusCode: 400,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: "Please enter a valid topic (maximum 500 characters)."
        })
      };
    }

    const safeCountry =
      typeof country === "string" ? country.slice(0, 100) : "United States";

    const safeLanguage =
      language === "Bangla" ? "Bangla" : "English";

    const safeInstructions =
      typeof instructions === "string"
        ? instructions.slice(0, 2000)
        : "";

    const safeYoutubeType =
      typeof youtubeType === "string"
        ? youtubeType.slice(0, 100)
        : "YouTube Video Script";

    // Create AI prompt
    const prompt = `
You are MarketingMate AI, a professional digital marketing assistant.

Your task is to generate high-quality, useful and practical marketing content.

SELECTED TOOL:
${toolNames[tool]}

MAIN TOPIC OR KEYWORD:
${topic.trim()}

TARGET COUNTRY:
${safeCountry}

OUTPUT LANGUAGE:
${safeLanguage}

YOUTUBE CONTENT TYPE:
${tool === "youtube" ? safeYoutubeType : "Not applicable"}

ADDITIONAL INSTRUCTIONS:
${safeInstructions || "No additional instructions."}

IMPORTANT RULES:

1. Write the complete answer in ${safeLanguage}.
2. Make the content relevant to the target country: ${safeCountry}.
3. Provide useful, detailed and practical information.
4. Use clear headings and organized formatting.
5. Avoid unnecessary repetition.
6. Do not invent statistics, search volumes, CPC values or guaranteed results.
7. Clearly label estimates and assumptions.
8. Make the answer easy to copy and use.
9. Follow the selected tool's purpose.

TOOL-SPECIFIC REQUIREMENTS:

SEO ARTICLE GENERATOR:
Create an SEO-friendly article with:
- SEO title
- Meta description
- Introduction
- Organized H2 and H3 headings
- Detailed article content
- Relevant keyword usage
- FAQ section
- Conclusion

KEYWORD RESEARCH:
Provide:
- Primary keyword ideas
- Long-tail keywords
- Related keywords
- Search intent
- Content ideas
- Keyword difficulty and search volume only as estimates if actual data is unavailable

META GENERATOR:
Generate:
- SEO title options
- Meta descriptions
- URL slug
- Focus keyword
- Related keywords
- Social sharing description

CPA MARKETING AI:
Provide:
- CPA offer promotion strategy
- Target audience
- Traffic source suggestions
- SEO content ideas
- Landing page recommendations
- Conversion optimization ideas
- Compliance and disclosure recommendations

SOCIAL MEDIA AI:
Create:
- Engaging social media post
- Caption
- Relevant hashtags
- Call to action
- Audience engagement ideas

EMAIL MARKETING AI:
Create:
- Email subject line
- Preview text
- Email body
- Call to action
- Follow-up email idea

MARKETING STRATEGY AI:
Provide:
- Business and audience overview
- Marketing objectives
- Target audience
- Marketing channels
- Content strategy
- SEO strategy
- Promotion plan
- Performance measurement
- Practical action plan

YOUTUBE AI:
Generate the requested YouTube content type:
${safeYoutubeType}

Include relevant:
- Audience targeting
- Engaging hooks
- SEO keywords
- Call to action
- Content structure

Now generate the best possible result.
`;

    // Call Google Gemini API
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
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            topP: 0.9,
            maxOutputTokens: 8192
          }
        })
      }
    );

    const result = await response.json();

    // Handle Gemini API errors
    if (!response.ok) {
      const apiError =
        result.error?.message || "Gemini API request failed.";

      return {
        statusCode: response.status,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: apiError
        })
      };
    }

    // Extract generated text
    const output = result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!output) {
      return {
        statusCode: 502,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: "Gemini did not return any text. Please try again."
        })
      };
    }

    // Successful response
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify({
        output: output
      })
    };

  } catch (error) {
    console.error("MarketingMate AI Error:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        error: "Server error. Please try again later."
      })
    };
  }
};
