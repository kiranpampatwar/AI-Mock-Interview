from django.db import models

class InterviewSession(models.Model):
    role = models.CharField(max_length=100)
    seniority = models.CharField(max_length=50)
    focus_area = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.seniority} {self.role} - {self.created_at.strftime('%Y-%m-%d %H:%M')}"

class QuestionEvaluation(models.Model):
    session = models.ForeignKey(InterviewSession, related_name='evaluations', on_delete=models.CASCADE, null=True, blank=True)
    question = models.TextField()
    user_answer = models.TextField()
    score = models.IntegerField(default=0)
    clarity_score = models.IntegerField(default=0)
    technical_score = models.IntegerField(default=0)
    structure_score = models.IntegerField(default=0)
    ideal_answer = models.TextField()

    def __str__(self):
        return f"Eval for Q: {self.question[:30]}"