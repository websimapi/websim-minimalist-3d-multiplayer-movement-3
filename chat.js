// chat.js
export function setupChat(room) {
    const chatDisplay = document.getElementById('chat-display');
    const chatInput = document.getElementById('chat-input');
    const chatSendButton = document.getElementById('chat-send');

    chatSendButton.addEventListener('click', () => {
        const message = chatInput.value.trim();
        if (message !== '') {
            room.send({
                type: 'chatMessage',
                message: message,
                username: room.peers[room.clientId].username
            });
            chatInput.value = ''; // Clear the input
        }
    });

    // Listen for incoming chat messages
    room.onmessage = (event) => {
        const data = event.data;
        if (data.type === 'chatMessage') {
            const messageElement = document.createElement('p');
            messageElement.textContent = `${data.username}: ${data.message}`;
            chatDisplay.appendChild(messageElement);

            // Scroll to the bottom of the chat display
            chatDisplay.scrollTop = chatDisplay.scrollHeight;
        } else {
            // Handle other events
            console.log("Received event:", data);
        }
    };
}