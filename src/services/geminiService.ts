import { GoogleGenAI, Type, Modality, GenerateContentResponse } from "@google/genai";

const getApiKey = () => {
  // Use process.env.API_KEY which is injected by the platform after key selection
  const key = (typeof process !== 'undefined' && process.env?.API_KEY) || 
              (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) || 
              (import.meta.env?.VITE_GEMINI_API_KEY);
  return key || "";
};

export interface HairstyleRecommendation {
  name: string;
  description: string;
  pros: string;
  expectedEffect: string;
}

export interface AnalysisResult {
  faceShape: string;
  description: string;
  features: {
    eyebrows: string;
    eyes: string;
    nose: string;
    lips: string;
    overall: string;
  };
  recommendations: HairstyleRecommendation[];
}

export async function analyzeFaceShape(base64Image: string, existingStyles?: HairstyleRecommendation[]): Promise<AnalysisResult> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  let stylebookContext = "";
  if (existingStyles && existingStyles.length > 0) {
    stylebookContext = `사용자가 이미 선호하는 스타일들(스타일북): ${existingStyles.map(s => s.name).join(", ")}. 
    이 스타일들의 특징을 참고하여 사용자의 취향을 반영하면서도 새로운 시도가 될 수 있는 스타일을 3가지 추가로 포함해서 총 6가지를 추천해주세요.`;
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(",")[1],
            },
          },
          {
            text: `이 이미지의 얼굴을 매우 정밀하게 분석해주세요. 결과는 반드시 한국어로 작성해야 합니다. 
            분석 시 얼굴의 가로세로 비율, 턱선, 이마 너비, 광대뼈 돌출 정도 등을 고려하여 정확한 얼굴형을 판별해주세요.
            
            ${stylebookContext}
            
            JSON 형식으로 다음 키를 포함해 반환해주세요: 
            'faceShape' (예: 계란형, 둥근형, 긴 얼굴형, 각진형, 하트형, 다이아몬드형, 역삼각형 등), 
            'description' (얼굴형의 특징과 장단점에 대한 상세한 설명), 
            'features' (객체: 'eyebrows', 'eyes', 'nose', 'lips', 'overall' 각각에 대한 상세 분석 내용 포함), 
            'recommendations' (이 얼굴형과 이목구비 조화에 어울리는 최신 유행 헤어스타일 6가지 리스트).
            
            각 추천 스타일은 다음 필드를 포함하는 객체여야 합니다:
            - 'name': 헤어스타일 명칭
            - 'description': 스타일의 특징 설명
            - 'pros': 이 스타일의 장점
            - 'expectedEffect': 사용자의 얼굴형에 적용했을 때 기대되는 보정 효과나 이미지 변화`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          faceShape: { type: Type.STRING },
          description: { type: Type.STRING },
          features: {
            type: Type.OBJECT,
            properties: {
              eyebrows: { type: Type.STRING },
              eyes: { type: Type.STRING },
              nose: { type: Type.STRING },
              lips: { type: Type.STRING },
              overall: { type: Type.STRING },
            },
            required: ["eyebrows", "eyes", "nose", "lips", "overall"],
          },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                pros: { type: Type.STRING },
                expectedEffect: { type: Type.STRING },
              },
              required: ["name", "description", "pros", "expectedEffect"],
            },
          },
        },
        required: ["faceShape", "description", "features", "recommendations"],
      },
    },
  });

  return JSON.parse(response.text || "{}") as AnalysisResult;
}

export async function applyHairstyle(
  userImageBase64: string,
  hairstyleDescription: string,
  hairstyleImageBase64?: string
): Promise<string | null> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const parts: any[] = [
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: userImageBase64.split(",")[1],
      },
    },
    {
      text: hairstyleImageBase64 
        ? `Apply the hairstyle shown in the second image to the subject in the first image. 
           CRITICAL: Keep the subject's facial features, bone structure, and identity EXACTLY the same. 
           Do not distort the face. Only change the hair. 
           If the subject is an animated or illustrated character, maintain that specific artistic style perfectly. 
           The result should be a high-quality, seamless integration of the new hair onto the original face.`
        : `Apply a ${hairstyleDescription} hairstyle to the subject in this image. 
           CRITICAL: Keep the subject's facial features, bone structure, and identity EXACTLY the same. 
           Do not distort the face. Only change the hair. 
           If the subject is an animated or illustrated character, maintain that specific artistic style perfectly. 
           The result should be a high-quality, seamless integration of the new hair onto the original face.`,
    },
  ];

  if (hairstyleImageBase64) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: hairstyleImageBase64.split(",")[1],
      },
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: { parts },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  return null;
}

export async function changeHairColor(
  imageBase64: string,
  colorDescription: string
): Promise<string | null> {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: imageBase64.split(",")[1],
          },
        },
        {
          text: `Change the hair color of the person in this image to ${colorDescription}. Keep the hairstyle and facial features exactly the same. The result should look like a real photo.`,
        },
      ],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  return null;
}
