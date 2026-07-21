import requests
import json

base_url = 'http://localhost:3000/api'

# 1. Login as citizen
res = requests.post(f"{base_url}/auth/login", json={"email": "citizen@drishti.ai", "password": "Citizen@123"})
if res.status_code != 200:
    print("Login Failed:", res.text)
    exit(1)
    
token = res.json()['token']
headers = {'Authorization': f'Bearer {token}'}

print("Login Success!")

# 2. Test Greeting (Should trigger natural conversational mode)
payload1 = {"content": "Hi KAVACH, how are you?", "type": "text"}
res1 = requests.post(f"{base_url}/ai/citizen-shield", json=payload1, headers=headers)
print("\n[Greeting Test]")
print(json.dumps(res1.json(), indent=2))

# 3. Test Scam Detection
payload2 = {"content": "I got a call saying I am under digital arrest from CBI", "type": "text"}
res2 = requests.post(f"{base_url}/ai/citizen-shield", json=payload2, headers=headers)
print("\n[Scam Detection Test]")
print(json.dumps(res2.json(), indent=2))
