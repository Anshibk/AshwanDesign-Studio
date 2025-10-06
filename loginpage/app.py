from flask import Flask, render_template, request, redirect, url_for

app = Flask(__name__)

@app.route('/')
def home():
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username_or_email = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        if username_or_email.lower() == 'ashwan' and password == '123':
            server_ip = request.host.split(':')[0]
            return redirect(f'http://{server_ip}:5001/')
        return render_template('login.html', error='Invalid username or password')
    return render_template('login.html')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)