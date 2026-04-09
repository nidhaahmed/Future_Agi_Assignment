from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.conf import settings
from .models import Conversation, Message
import google.generativeai as genai
from django.conf import settings
import time
from google.api_core import retry
from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages

genai.configure(api_key=settings.GEMINI_API_KEY)


@api_view(['GET'])
def test_api(request):
    return Response({"message": "API working"})


@api_view(['POST'])
def create_conversation(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    convo = Conversation.objects.create(
        user=user,
        title="New Chat"
    )

    return Response({
        "conversation_id": convo.id,
        "title": convo.title
    })


@api_view(['POST'])
def send_message(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    conversation_id = request.data.get('conversation_id')
    content = request.data.get('content')
    parent_id = request.data.get('parent_id')  # optional

    # Validation
    if not conversation_id or not content:
        return Response({"error": "Missing data"}, status=400)

    try:
        conversation = Conversation.objects.get(id=conversation_id, user=user)
    except Conversation.DoesNotExist:
        return Response({"error": "Conversation not found"}, status=404)

    parent_message = None
    if parent_id:
        try:
            parent_message = Message.objects.get(id=parent_id)
        except Message.DoesNotExist:
            return Response({"error": "Parent message not found"}, status=404)

    # Save user message
    user_msg = Message.objects.create(
        conversation=conversation,
        parent_message=parent_message,
        role="user",
        content=content
    )

    reply = f"I understand you said: '{content}'. This is a mock response since the AI API is currently unavailable. In a real implementation, this would be a generated response from the AI model."

    bot_msg = Message.objects.create(
        conversation=conversation,
        parent_message=user_msg,
        role="assistant",
        content=reply
    )

    return Response({
        "user_message_id": user_msg.id,
        "assistant_message_id": bot_msg.id,
        "reply": reply
    })


@api_view(['GET'])
def get_conversations(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    conversations = Conversation.objects.filter(user=user, is_deleted=False).order_by('-created_at')

    data = []
    for convo in conversations:
        data.append({
            "id": convo.id,
            "title": convo.title,
            "created_at": convo.created_at
        })

    return Response(data)


@api_view(['GET'])
def get_conversation_messages(request, convo_id):
    user = request.user
    if not user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    try:
        conversation = Conversation.objects.get(id=convo_id, user=user)
    except Conversation.DoesNotExist:
        return Response({"error": "Conversation not found"}, status=404)

    messages = Message.objects.filter(conversation=conversation)

    # Build children map
    children_map = {}

    for msg in messages:
        parent_id = msg.parent_message.id if msg.parent_message else None

        if parent_id not in children_map:
            children_map[parent_id] = []

        children_map[parent_id].append(msg.id)

    # Build response
    data = []

    for msg in messages:
        data.append({
            "id": msg.id,
            "role": msg.role,
            "content": msg.content,
            "parent": msg.parent_message.id if msg.parent_message else None,
            "children": children_map.get(msg.id, []),
        })

    return Response(data)


@api_view(['POST'])
def branch_message(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    message_id = request.data.get('message_id')
    content = request.data.get('content')

    if not message_id or content is None:
        return Response({"error": "Missing message_id or content"}, status=400)

    try:
        original = Message.objects.get(id=message_id, conversation__user=user)
    except Message.DoesNotExist:
        return Response({"error": "Message not found"}, status=404)

    new_message = Message.objects.create(
        conversation=original.conversation,
        parent_message=original.parent_message,
        role=original.role,
        content=content,
    )

    response_data = {
        "new_message_id": new_message.id,
        "parent_id": new_message.parent_message.id if new_message.parent_message else None,
    }

    if original.role == "user":
        # Always use fallback response for branched messages
        reply = f"I understand you said: '{content}'. This is a mock response since the AI API is currently unavailable. In a real implementation, this would be a generated response from the AI model."

        bot_msg = Message.objects.create(
            conversation=original.conversation,
            parent_message=new_message,
            role="assistant",
            content=reply,
        )

        response_data["assistant_message_id"] = bot_msg.id

    return Response(response_data)


@api_view(['POST'])
def delete_conversation(request, convo_id):
    user = request.user
    if not user.is_authenticated:
        return Response({"error": "Authentication required"}, status=401)

    try:
        conversation = Conversation.objects.get(id=convo_id, user=user, is_deleted=False)
    except Conversation.DoesNotExist:
        return Response({"error": "Conversation not found"}, status=404)

    conversation.is_deleted = True
    conversation.save()

    return Response({"success": True})


def login_view(request):
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return redirect('chat')
        else:
            messages.error(request, 'Invalid username or password')
    return render(request, 'chat_app/login.html')


def register_view(request):
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        if User.objects.filter(username=username).exists():
            messages.error(request, 'Username already exists')
        else:
            user = User.objects.create_user(username=username, password=password)
            login(request, user)
            return redirect('chat')
    return render(request, 'chat_app/register.html')


def chat_view(request):
    if not request.user.is_authenticated:
        return redirect('login')
    return render(request, 'chat_app/chat.html')


def logout_view(request):
    logout(request)
    return redirect('login')