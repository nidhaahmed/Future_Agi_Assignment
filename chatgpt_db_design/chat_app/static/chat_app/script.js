// Global variables
let currentConversationId = null;
let messages = [];
let currentBranchPath = [];

// DOM elements
const conversationsList = document.getElementById("conversations-list");
const chatMessages = document.getElementById("chat-messages");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");
const newChatBtn = document.getElementById("new-chat-btn");
const conversationTitle = document.getElementById("conversation-title");
const logoutBtn = document.getElementById("logout-btn");
const loadingOverlay = document.getElementById("loading-overlay");

// Initialize the app
document.addEventListener("DOMContentLoaded", function () {
  loadConversations();
  setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
  sendBtn.addEventListener("click", sendMessage);
  messageInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
  newChatBtn.addEventListener("click", createNewConversation);
  logoutBtn.addEventListener("click", logout);
  messageInput.addEventListener("input", adjustTextareaHeight);
}

// Adjust textarea height
function adjustTextareaHeight() {
  messageInput.style.height = "auto";
  messageInput.style.height = Math.min(messageInput.scrollHeight, 200) + "px";
}

// API helper functions
async function apiRequest(url, options = {}) {
  const defaultOptions = {
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": getCSRFToken(),
    },
  };

  const response = await fetch(url, { ...defaultOptions, ...options });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json();
}

function getCSRFToken() {
  // Try meta tag first
  const metaToken = document.querySelector('meta[name="csrf-token"]');
  if (metaToken) {
    return metaToken.getAttribute("content");
  }

  // Fallback to cookie
  const cookieValue = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrftoken="))
    ?.split("=")[1];
  return cookieValue || "";
}

// Load conversations
async function loadConversations() {
  try {
    const conversations = await apiRequest("/api/conversations/");
    renderConversations(conversations);
  } catch (error) {
    console.error("Error loading conversations:", error);
  }
}

// Render conversations in sidebar
function renderConversations(conversations) {
  conversationsList.innerHTML = "";

  if (conversations.length === 0) {
    conversationsList.innerHTML =
      '<div class="empty-state">No chats yet. Start a new chat.</div>';
    return;
  }

  conversations.forEach((conversation) => {
    const conversationItem = document.createElement("div");
    conversationItem.className = "conversation-item";
    conversationItem.dataset.id = conversation.id;
    if (conversation.id === currentConversationId) {
      conversationItem.classList.add("active");
    }

    conversationItem.innerHTML = `
            <span class="conversation-title">${conversation.title}</span>
            <button class="delete-conversation" data-id="${conversation.id}">🗑️</button>
        `;

    conversationItem.addEventListener("click", (e) => {
      if (!e.target.classList.contains("delete-conversation")) {
        selectConversation(conversation.id);
      }
    });

    const deleteBtn = conversationItem.querySelector(".delete-conversation");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteConversation(conversation.id);
    });

    conversationsList.appendChild(conversationItem);
  });
}

// Select a conversation
async function selectConversation(conversationId) {
  currentConversationId = conversationId;
  currentBranchPath = [];

  // Update active state in sidebar
  document.querySelectorAll(".conversation-item").forEach((item) => {
    item.classList.remove("active");
  });
  document
    .querySelector(`[data-id="${conversationId}"]`)
    ?.closest(".conversation-item")
    .classList.add("active");

  try {
    const data = await apiRequest(`/api/conversation/${conversationId}/`);
    messages = data;
    currentBranchPath = getDefaultBranchPath();
    renderMessages();
    updateConversationTitle();
  } catch (error) {
    console.error("Error loading conversation:", error);
  }
}

function getDefaultBranchPath() {
  if (messages.length === 0) {
    return [];
  }

  // Check if there are any actual branches (messages with multiple children)
  const hasBranches = messages.some((msg) => (msg.children || []).length > 1);

  if (!hasBranches) {
    // No branches: show ALL messages as a linear conversation
    return null; // null signals "show all linear messages"
  }

  // Has branches: find the most recent leaf and build path to it
  const leaves = messages.filter((msg) => (msg.children || []).length === 0);
  if (leaves.length === 0) {
    return [];
  }

  const latestLeaf = leaves.reduce(
    (latest, msg) => (!latest || msg.id > latest.id ? msg : latest),
    null,
  );

  const path = [];
  let current = latestLeaf;
  while (current) {
    path.unshift(current.id);
    current = messages.find((msg) => msg.id === current.parent);
  }

  return path;
}

// Render messages
function renderMessages() {
  chatMessages.innerHTML = "";

  if (messages.length === 0) {
    chatMessages.innerHTML =
      '<div class="welcome-message"><h3>Welcome to ChatGPT Clone</h3><p>Select a conversation from the sidebar or start a new chat.</p></div>';
    return;
  }

  // Build the current branch path
  const branchMessages = getBranchMessages();

  branchMessages.forEach((message) => {
    const messageElement = createMessageElement(message);
    chatMessages.appendChild(messageElement);
  });

  // Scroll to bottom
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Get messages for current branch
function getBranchMessages() {
  if (currentBranchPath === null) {
    // Linear conversation: show all messages in order
    return messages.sort((a, b) => a.id - b.id);
  }

  if (currentBranchPath.length === 0) {
    // Root messages (no parent)
    return messages.filter((msg) => msg.parent === null);
  }

  const branchMessages = [];
  let currentId = currentBranchPath[currentBranchPath.length - 1];

  // Build path from root to current
  while (currentId) {
    const message = messages.find((msg) => msg.id === currentId);
    if (!message) break;
    branchMessages.unshift(message);
    currentId = message.parent;
  }

  return branchMessages;
}

// Create message element
function createMessageElement(message) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${message.role}`;
  messageDiv.dataset.messageId = message.id;

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = message.content;

  const controls = document.createElement("div");
  controls.className = "message-controls";

  const editBtn = document.createElement("button");
  editBtn.className = "control-btn edit-btn";
  editBtn.textContent = "✏️";
  editBtn.addEventListener("click", () => editMessage(message.id));

  controls.appendChild(editBtn);
  messageDiv.appendChild(bubble);
  messageDiv.appendChild(controls);

  // Only show branch controls if this message has multiple child branches
  if (message.children && message.children.length > 1) {
    const branchControls = createBranchControls(message);
    messageDiv.appendChild(branchControls);
  }

  return messageDiv;
}

// Create branch controls
function createBranchControls(message) {
  const childIds = message.children || [];

  let activeIndex = 0;
  if (currentBranchPath !== null && currentBranchPath.length > 0) {
    const pathIndex = currentBranchPath.indexOf(message.id);
    if (pathIndex !== -1 && pathIndex < currentBranchPath.length - 1) {
      const activeChildId = currentBranchPath[pathIndex + 1];
      const idx = childIds.indexOf(activeChildId);
      activeIndex = idx !== -1 ? idx : 0;
    }
  }

  const controls = document.createElement("div");
  controls.className = "branch-controls";

  const prevBtn = document.createElement("button");
  prevBtn.className = "branch-btn";
  prevBtn.textContent = "◀";
  prevBtn.disabled = childIds.length < 2;
  prevBtn.addEventListener("click", () => {
    const nextIndex = (activeIndex - 1 + childIds.length) % childIds.length;
    switchToBranch(childIds[nextIndex]);
  });

  const label = document.createElement("span");
  label.className = "branch-label";
  label.textContent = `${activeIndex + 1}/${childIds.length}`;

  const nextBtn = document.createElement("button");
  nextBtn.className = "branch-btn";
  nextBtn.textContent = "▶";
  nextBtn.disabled = childIds.length < 2;
  nextBtn.addEventListener("click", () => {
    const nextIndex = (activeIndex + 1) % childIds.length;
    switchToBranch(childIds[nextIndex]);
  });

  controls.appendChild(prevBtn);
  controls.appendChild(label);
  controls.appendChild(nextBtn);

  return controls;
}

// Switch to a different branch
function switchToBranch(childId) {
  const leaf = findLeafInBranch(childId);
  if (!leaf) return;

  const newPath = buildPathToMessage(leaf.id);
  currentBranchPath = newPath;
  renderMessages();
}

function findLeafInBranch(rootId) {
  let current = messages.find((msg) => msg.id === rootId);
  while (current && current.children && current.children.length > 0) {
    const nextChildId = current.children.reduce(
      (maxId, id) => (id > maxId ? id : maxId),
      current.children[0],
    );
    current = messages.find((msg) => msg.id === nextChildId);
  }
  return current;
}

function buildPathToMessage(messageId) {
  const newPath = [];
  let current = messages.find((msg) => msg.id === messageId);

  while (current) {
    newPath.unshift(current.id);
    current = current.parent
      ? messages.find((msg) => msg.id === current.parent)
      : null;
  }

  return newPath;
}

// Edit message
async function editMessage(messageId) {
  const message = messages.find((msg) => msg.id === messageId);
  if (!message) return;

  const newContent = prompt(
    "Edit message and create a branch:",
    message.content,
  );
  if (newContent === null || newContent.trim() === "") {
    return;
  }

  showLoading();
  try {
    const response = await apiRequest("/api/message/branch/", {
      method: "POST",
      body: JSON.stringify({
        message_id: messageId,
        content: newContent,
      }),
    });

    await selectConversation(currentConversationId);
    // After branching, getDefaultBranchPath will find the latest branch
    currentBranchPath = getDefaultBranchPath();
    renderMessages();
  } catch (error) {
    console.error("Error branching message:", error);
    alert("Could not branch this message. Please try again.");
  } finally {
    hideLoading();
  }
}

// Send message
async function sendMessage() {
  const content = messageInput.value.trim();
  if (!content) return;

  // If no conversation selected, create new one
  if (!currentConversationId) {
    await createNewConversation();
  }

  showLoading();

  try {
    const sortedMessages = [...messages].sort((a, b) => a.id - b.id);
    const latestMessage = sortedMessages.length
      ? sortedMessages[sortedMessages.length - 1]
      : null;
    const parentId =
      currentBranchPath === null
        ? latestMessage?.id || null
        : currentBranchPath.length > 0
          ? currentBranchPath[currentBranchPath.length - 1]
          : null;

    const response = await apiRequest("/api/message/send/", {
      method: "POST",
      body: JSON.stringify({
        conversation_id: currentConversationId,
        content: content,
        parent_id: parentId,
      }),
    });

    // Reload conversation to get updated messages
    await selectConversation(currentConversationId);

    // Clear input
    messageInput.value = "";
    adjustTextareaHeight();
  } catch (error) {
    console.error("Error sending message:", error);
    alert("Error sending message. Please try again.");
  } finally {
    hideLoading();
  }
}

// Create new conversation
async function createNewConversation() {
  try {
    const response = await apiRequest("/api/conversation/create/", {
      method: "POST",
    });

    currentConversationId = response.conversation_id;
    currentBranchPath = [];
    messages = [];

    // Reload conversations and select the new one
    await loadConversations();
    await selectConversation(currentConversationId);
  } catch (error) {
    console.error("Error creating conversation:", error);
  }
}

// Delete conversation
async function deleteConversation(conversationId) {
  if (!confirm("Are you sure you want to delete this conversation?")) return;

  try {
    await apiRequest(`/api/conversation/${conversationId}/delete/`, {
      method: "POST",
    });

    await loadConversations();

    if (currentConversationId === conversationId) {
      currentConversationId = null;
      messages = [];
      renderMessages();
      updateConversationTitle();
    }
  } catch (error) {
    console.error("Error deleting conversation:", error);
    alert("Could not delete conversation. Please try again.");
  }
}

// Update conversation title
function updateConversationTitle() {
  if (currentConversationId) {
    const conversation = document.querySelector(
      `[data-id="${currentConversationId}"]`,
    );
    if (conversation) {
      conversationTitle.textContent = conversation.textContent.trim();
    }
  } else {
    conversationTitle.textContent = "Select a conversation";
  }
}

// Loading functions
function showLoading() {
  loadingOverlay.style.display = "flex";
  sendBtn.disabled = true;
}

function hideLoading() {
  loadingOverlay.style.display = "none";
  sendBtn.disabled = false;
}

// Logout
function logout() {
  window.location.href = "/api/logout/";
}
