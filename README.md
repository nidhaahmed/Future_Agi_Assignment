# ChatGPT Database Design

A Django-based web application that simulates a ChatGPT-like interface with conversation management, message threading, and API support for creating and managing chat conversations.

## Overview

This project implements a full-stack chat application with:

- User authentication (login/register)
- Real-time conversation management
- Message threading with parent-child relationships
- Conversation branching capabilities
- RESTful API endpoints for programmatic access
- Integration with Google Generative AI (Gemini)

## Features

- **User Authentication**: Secure login and registration system
- **Conversation Management**: Create, view, and delete conversations
- **Message Threading**: Support for hierarchical message structures with parent-child relationships
- **Conversation Branching**: Create alternative branches from any message in a conversation
- **RESTful API**: Complete API for conversation and message operations
- **Responsive Frontend**: HTML/CSS/JavaScript interface for chat interactions
- **Database Persistence**: SQLite database for storing all conversations and messages

## Project Structure

```
chatgpt_db_design/
├── chat_app/                           # Main Django application
│   ├── migrations/                     # Database migrations
│   ├── static/chat_app/               # Static files
│   │   ├── script.js                  # Frontend JavaScript
│   │   └── styles.css                 # Frontend styles
│   ├── templates/chat_app/            # HTML templates
│   │   ├── chat.html                  # Chat interface
│   │   ├── login.html                 # Login page
│   │   └── register.html              # Registration page
│   ├── admin.py                       # Django admin configuration
│   ├── apps.py                        # Application configuration
│   ├── models.py                      # Database models
│   ├── tests.py                       # Unit tests
│   ├── urls.py                        # URL routing
│   └── views.py                       # View logic and API endpoints
├── chatgpt_db_design/                 # Project settings
│   ├── settings.py                    # Django settings
│   ├── urls.py                        # Main URL routing
│   ├── wsgi.py                        # WSGI configuration
│   └── asgi.py                        # ASGI configuration
├── db.sqlite3                         # SQLite database (auto-generated)
├── manage.py                          # Django management script
└── test_script.py                     # Test script for database operations
```

## Installation

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- Virtual environment (recommended)

### Setup Steps

1. **Clone or navigate to the project directory:**

   ```bash
   cd chatgpt_db_design
   ```

2. **Create a virtual environment (optional but recommended):**

   ```bash
   python -m venv venv
   ```

3. **Activate the virtual environment:**
   - **Windows:**
     ```bash
     venv\Scripts\activate
     ```
   - **macOS/Linux:**
     ```bash
     source venv/bin/activate
     ```

4. **Install dependencies:**

   ```bash
   pip install -r requirements.txt
   ```

   Key dependencies:
   - Django
   - djangorestframework
   - google-generativeai
   - python-dotenv (for environment variables)

5. **Apply database migrations:**

   ```bash
   python manage.py migrate
   ```

6. **Create a superuser (admin account):**
   ```bash
   python manage.py createsuperuser
   ```

## Configuration

### Environment Variables

Create a `.env` file in the project root directory:

```bash
GEMINI_API_KEY=your_google_gemini_api_key_here
DEBUG=True
SECRET_KEY=your_django_secret_key_here
```

Update `settings.py` to load environment variables using `python-dotenv` or similar.

## Running the Application

### Development Server

1. **Start the Django development server:**

   ```bash
   python manage.py runserver
   ```

2. **Access the application:**
   - Frontend: http://localhost:8000/chat/
   - Admin panel: http://localhost:8000/admin/

### Running Tests

```bash
python manage.py test
```

### Test Script

Run the included test script to verify database operations:

```bash
python test_script.py
```

## Database Schema

### Models

#### User

- Standard Django User model handling authentication

#### Conversation

- `id` (Primary Key)
- `user` (Foreign Key to User)
- `title` (CharField, max_length=255)
- `is_deleted` (BooleanField, default=False)
- `created_at` (DateTimeField, auto_now_add=True)

#### Message

- `id` (Primary Key)
- `conversation` (Foreign Key to Conversation)
- `parent_message` (Self Foreign Key, nullable)
- `role` (CharField) - 'user' or 'assistant'
- `content` (TextField)
- `created_at` (DateTimeField, auto_now_add=True)

## API Endpoints

### Authentication

- `POST /login/` - User login
- `POST /register/` - User registration
- `POST /logout/` - User logout

### Conversations

- `GET /chat/conversations/` - List all conversations for authenticated user
- `POST /chat/conversation/create/` - Create a new conversation
- `GET /chat/conversation/<convo_id>/` - Get all messages in a conversation
- `POST /chat/conversation/<convo_id>/delete/` - Delete a conversation

### Messages

- `POST /chat/message/send/` - Send a new message
- `POST /chat/message/branch/` - Create a branched conversation from a message

### Testing

- `GET /chat/test/` - Test API endpoint

## Technologies Used

- **Backend**: Django 4.x, Python 3.8+
- **Database**: SQLite
- **API**: Django REST Framework
- **AI Integration**: Google Generative AI (Gemini)
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Server**: Gunicorn (for production)

## Message Threading Architecture

The application supports hierarchical message structures:

- Messages have optional parent-message relationships
- This enables conversation branching
- The backend builds a tree structure of messages
- Each message tracks its children for easy navigation

Example structure:

```
User Message 1
└── Assistant Reply 1
    ├── User Message 2 (Branch A)
    │   └── Assistant Reply 2A
    └── User Message 2 (Branch B)
        └── Assistant Reply 2B
```

## Future Improvements

- [ ] Implement actual Google Generative AI integration
- [ ] Add real-time messaging using WebSockets
- [ ] Implement user profiles and preferences
- [ ] Add conversation sharing capabilities
- [ ] Implement search functionality for conversations
- [ ] Add conversation export (PDF, JSON)
- [ ] Rate limiting and usage analytics
- [ ] Support for multiple AI models
- [ ] Conversation tagging and organization
- [ ] Mobile app support

## Troubleshooting

### Common Issues

1. **API Key Error**
   - Ensure `GEMINI_API_KEY` is set in environment variables
   - Check Google Cloud console for valid API key

2. **Database Errors**
   - Run migrations: `python manage.py migrate`
   - Reset database: `python manage.py flush` (clears all data)

3. **Port Already in Use**
   - Use different port: `python manage.py runserver 8001`

## License

This project is provided as-is for educational purposes.

## Contributing

To contribute to this project:

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## Support

For issues or questions, please check the project structure and ensure all dependencies are properly installed.

---

**Last Updated**: April 2026
