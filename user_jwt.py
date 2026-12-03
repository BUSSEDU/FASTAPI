
import os
import jwt

SECRET_KEY = os.getenv(
    'SECRET_KEY',
    'clave-de-desarrollo-cambiar-en-produccion-1234'
)

def createToken(data: dict) -> str:
    token = jwt.encode(
        payload=data,
        key=SECRET_KEY,
        algorithm='HS256'
    )
    return token


def validateToken(token: str) -> dict:
    try:
        data = jwt.decode(
            token,
            key=SECRET_KEY,
            algorithms=['HS256']
        )
        return data

    except jwt.InvalidTokenError:
        return None
