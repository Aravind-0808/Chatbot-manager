import httpx
import asyncio

async def debug_chatbot():
    async with httpx.AsyncClient() as client:
        # Login first
        login_data = {'username': 'test@example.com', 'password': 'testpassword123'}
        response = await client.post('http://localhost:8000/api/v1/auth/login', data=login_data)
        if response.status_code == 200:
            token = response.json()['access_token']
            client.headers.update({'Authorization': f'Bearer {token}'})

            # Create chatbot
            chatbot_data = {
                'name': 'Test Knowledge Bot 3',
                'role': 'Knowledge Base Assistant',
                'description': 'A bot that answers from uploaded PDF knowledge base',
                'system_prompt': 'You are a helpful assistant that answers questions based ONLY on the provided context from the knowledge base.',
                'model_name': 'llama3',
                'temperature': 0.1,
                'max_tokens': 1000
            }

            response = await client.post('http://localhost:8000/api/v1/chatbots/', json=chatbot_data)
            print(f'Status: {response.status_code}')
            resp_data = response.json()
            print(f'Response keys: {list(resp_data.keys())}')
            print(f'Has id: {"id" in resp_data}')
            print(f'Has _id: {"_id" in resp_data}')
            if 'id' in resp_data:
                print(f'id value: {resp_data["id"]}')
            if '_id' in resp_data:
                print(f'_id value: {resp_data["_id"]}')
        else:
            print(f'Login failed: {response.status_code}')

if __name__ == "__main__":
    asyncio.run(debug_chatbot())