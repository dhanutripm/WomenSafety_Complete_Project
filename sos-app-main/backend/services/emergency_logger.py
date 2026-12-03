import logging

logging.basicConfig(
    filename="emergency_activity.log",
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)


def log_emergency(message):
    logging.info(message)


def log_emergency_error(message):
    logging.error(message)