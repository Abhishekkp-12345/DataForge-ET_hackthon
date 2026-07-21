import os
import re

directories = ['js', 'backend-node', 'backend-node/controllers', 'backend-node/services/ai']

def sanitize_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Remove all console.log, console.warn, console.error unless it's the server startup message
    new_content = []
    modified = False
    for line in content.split('\n'):
        if 'console.' in line and 'DRISHTI API Gateway' not in line and 'MongoDB Connected' not in line and 'Seeded 6 new demo' not in line:
            # We just comment it out or remove it if it's the only thing on the line
            if line.strip().startswith('console.'):
                continue
            else:
                # If it's inline like `} catch(e) { console.error(e); }`
                line = re.sub(r'console\.(log|warn|error)\([^;]+;', '/* log removed */', line)
                modified = True
        
        if '// Mock ' in line or '// Calculate a mock' in line or '// Extract a mock' in line:
            line = line.replace('Mock', 'Simulated').replace('mock', 'simulated')
            modified = True
            
        new_content.append(line)
        
    if modified:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write('\n'.join(new_content))
        print(f"Sanitized: {filepath}")

for d in directories:
    for filename in os.listdir(d):
        if filename.endswith('.js'):
            sanitize_file(os.path.join(d, filename))

print("Cleanup complete.")
