import json
from app.utils.llm_client import get_llm_client
from app.models.prompts import get_evaluation_prompt

class ReportGenerator:
    def __init__(self):
        self.llm = get_llm_client(temperature=0.5)
    
    def generate(self, session_id: str, qa_history: list, resume_data: dict, 
                 job_role: str, experience_level: str) -> dict:
        
        prompt = get_evaluation_prompt(job_role, experience_level, resume_data, qa_history)
        
        try:
            response = self.llm.invoke(prompt)
            content = response.content.strip()
            
            if content.startswith("```"):
                content = content.split("```")[1]
                if content.startswith("json"):
                    content = content[4:]
            
            report_data = json.loads(content)
            
            strengths = report_data.get("strengths", [])
            transformed_strengths = []
            for strength in strengths:
                if isinstance(strength, dict):
                    desc = strength.get('description', strength.get('strength', strength.get('name', '')))
                    example = strength.get('example', '')
                    if desc and example:
                        transformed_strengths.append(f"{desc}: {example}")
                    elif desc:
                        transformed_strengths.append(desc)
                    else:
                        transformed_strengths.append(str(strength))
                else:
                    transformed_strengths.append(str(strength))
            
            weaknesses = report_data.get("weaknesses", [])
            # Normalize varied feedback formats
            transformed_weaknesses = []
            for weakness in weaknesses:
                if isinstance(weakness, dict):
                    area = weakness.get('area', weakness.get('weakness', weakness.get('name', weakness.get('description', 'General'))))
                    description = weakness.get('description', weakness.get('weakness', ''))
                    tip = weakness.get('tip', weakness.get('improvement', weakness.get('suggestion', 'Focus on improvement in this area')))
                    
                    transformed_weaknesses.append({
                        "area": str(area),
                        "description": str(description) if description else None,
                        "tip": str(tip)
                    })
                else:
                    transformed_weaknesses.append({
                        "area": "General",
                        "description": str(weakness),
                        "tip": "Focus on improvement in this area"
                    })
            
            formatted_report = {
                "overallScore": report_data["overall_score"],
                "categoryScores": {
                    "technical": report_data["category_scores"]["technical"],
                    "communication": report_data["category_scores"]["communication"],
                    "problemSolving": report_data["category_scores"]["problemSolving"],
                    "projectKnowledge": report_data["category_scores"]["projectKnowledge"],
                    "behavioral": report_data["category_scores"]["behavioral"],
                },
                "questionAnalysis": [
                    {
                        "question": qa.get("question", ""),
                        "answer": qa.get("answer", ""),
                        "score": qa.get("score", 0),
                        "strengths": qa.get("strengths", []),
                        "improvements": qa.get("improvements", []),
                        "betterAnswer": qa.get("better_answer", "")
                    }
                    for qa in report_data.get("question_analysis", [])
                ],
                "strengths": transformed_strengths,
                "weaknesses": transformed_weaknesses,
                "percentile": report_data.get("percentile", 50),
                "actionPlan": {
                    "week1": report_data.get("action_plan", {}).get("week1", []),
                    "week2": report_data.get("action_plan", {}).get("week2", []),
                    "week3": report_data.get("action_plan", {}).get("week3", []),
                    "week4": report_data.get("action_plan", {}).get("week4", []),
                }
            }
            
            return formatted_report
            
        except (ValueError, KeyError) as error:
            raise ValueError("Invalid feedback response") from error
