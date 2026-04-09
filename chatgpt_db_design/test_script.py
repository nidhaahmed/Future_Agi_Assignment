import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "chatgpt_db_design.settings")
django.setup()

from django.contrib.auth.models import User
from chat_app.models import Conversation, Message

# Get or create user
user, _ = User.objects.get_or_create(username="testuser")

# Create conversation
convo = Conversation.objects.create(user=user, title="Test Chat")

# Create messages
msg1 = Message.objects.create(
    conversation=convo,
    parent_message=None,
    role="user",
    content="Hello"
)

msg2 = Message.objects.create(
    conversation=convo,
    parent_message=msg1,
    role="assistant",
    content="Hi there!"
)

print("Conversation:", convo)
print("Messages:", Message.objects.filter(conversation=convo))