from django.urls import path
from . import views
from django.contrib.auth.views import LogoutView

urlpatterns = [
    path('test/', views.test_api),
    path('conversation/create/', views.create_conversation),
    path('message/send/', views.send_message),
    path('conversations/', views.get_conversations),
    path('conversation/<int:convo_id>/', views.get_conversation_messages),
    path('message/branch/', views.branch_message),
    path('conversation/<int:convo_id>/delete/', views.delete_conversation),
    path('login/', views.login_view, name='login'),
    path('register/', views.register_view, name='register'),
    path('chat/', views.chat_view, name='chat'),
    path('logout/', views.logout_view, name='logout'),
]