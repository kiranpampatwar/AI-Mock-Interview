import os
import json
import traceback
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from google import genai
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

def clean_json(text):
    if not text:
        return {}
    cleaned = text.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return json.loads(cleaned.strip())

class GenerateQuestionsView(APIView):
    def post(self, request):
        try:
            role = request.data.get("role", "Software Engineer")
            seniority = request.data.get("seniority", "Fresher (0 Years)")
            skills = request.data.get("jobDescription", "Python")

            if not client:
                return Response({"questions": [f"Can you introduce yourself and walk us through your background with {skills}?"]}, status=200)

            prompt = f"""You are a professional hiring manager conducting an Internshala-style mock interview.
Target Role: {role}
Experience Level: {seniority}
Required Skills: {skills}

Generate the FIRST opening interview question. It must specifically target and test knowledge regarding: "{skills}".
Return strictly as JSON with key 'questions' containing an array with that ONE single string item.
Format: {{"questions": ["Your opening question here..."]}}
"""
            response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
            data = clean_json(response.text)
            questions = data.get("questions", [f"Can you introduce yourself and discuss your experience with {skills}?"])
            return Response({"questions": questions}, status=200)

        except Exception as e:
            print("Error in GenerateQuestionsView:", traceback.format_exc())
            skills = request.data.get("jobDescription", "your tech stack")
            return Response({"questions": [f"Can you walk us through your background and how you apply {skills}?"]}, status=200)


class GenerateNextQuestionView(APIView):
    def post(self, request):
        try:
            role = request.data.get("role", "Software Engineer")
            seniority = request.data.get("seniority", "Fresher (0 Years)")
            skills = request.data.get("jobDescription", "Python")
            history = request.data.get("history", [])

            if len(history) >= 4:
                return Response({"nextQuestion": None, "finished": True}, status=200)

            if not client:
                return Response({"nextQuestion": f"How do you handle debugging when working with {skills}?", "finished": False}, status=200)

            history_str = ""
            for i, h in enumerate(history):
                history_str += f"Q{i+1}: {h.get('question')}\nA{i+1}: {h.get('answer')}\n\n"

            prompt = f"""You are conducting a progressive corporate technical interview (Turn {len(history) + 1} of 4).
Target Role: {role}
Experience Level: {seniority}
Skills: {skills}

Conversation History:
{history_str}

Formulate the NEXT unique follow-up question. Do not repeat previous questions. Drill down specifically into: "{skills}".
Return strictly JSON with key 'nextQuestion'.
Format: {{"nextQuestion": "Your unique follow-up question here..."}}
"""
            response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
            data = clean_json(response.text)
            next_q = data.get("nextQuestion")

            if not next_q:
                fallbacks = [
                    f"How do you handle validation or edge cases when working with {skills}?",
                    f"Can you explain a core feature or function in {skills} that you frequently use?",
                    f"What best practices do you follow when writing code in {skills}?"
                ]
                next_q = fallbacks[len(history) % len(fallbacks)]

            return Response({"nextQuestion": next_q, "finished": False}, status=200)

        except Exception as e:
            print("Error in GenerateNextQuestionView:", traceback.format_exc())
            skills = request.data.get("jobDescription", "your tech stack")
            return Response({"nextQuestion": f"Can you describe a practical project component where you implemented {skills}?", "finished": False}, status=200)


class EvaluateAnswerView(APIView):
    def post(self, request):
        try:
            question = request.data.get("question", "")
            answer = request.data.get("answer", "")
            role = request.data.get("role", "Developer")
            seniority = request.data.get("seniority", "Fresher")

            if not client:
                return Response({
                    "score": 75,
                    "technicalDepth": "Addressed fundamental logic.",
                    "communication": "Clear delivery.",
                    "idealAnswer": "An ideal response would provide specific technical details."
                }, status=200)

            prompt = f"""Evaluate this candidate response for a {seniority} {role} interview.
Question: "{question}"
Candidate Answer: "{answer}"

Provide professional scoring and feedback insights. Return strictly JSON with keys:
- "score": integer from 0 to 100
- "technicalDepth": short appraisal of technical accuracy
- "communication": short appraisal of clarity and structured articulation
- "idealAnswer": a complete, professional model response showing industry best practices.
"""
            response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
            return Response(clean_json(response.text), status=200)
        except Exception as e:
            print("Error in EvaluateAnswerView:", traceback.format_exc())
            return Response({
                "score": 75,
                "technicalDepth": "Addressed fundamental logic.",
                "communication": "Clear delivery.",
                "idealAnswer": "An ideal response would provide specific technical implementation details."
            }, status=200)