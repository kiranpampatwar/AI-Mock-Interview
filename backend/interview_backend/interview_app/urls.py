from django.contrib import admin
from django.urls import path
from interview_app.views import (
    GenerateQuestionsView, 
    GenerateNextQuestionView, 
    EvaluateAnswerView
)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/generate-questions', GenerateQuestionsView.as_view()),
    path('api/generate-questions/', GenerateQuestionsView.as_view()),
    path('api/next-question', GenerateNextQuestionView.as_view()),
    path('api/next-question/', GenerateNextQuestionView.as_view()),
    path('api/evaluate-answer', EvaluateAnswerView.as_view()),
    path('api/evaluate-answer/', EvaluateAnswerView.as_view()),
]