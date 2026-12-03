from apscheduler.schedulers.background import BackgroundScheduler

from backend.services.background_worker import process_due_tasks


scheduler = BackgroundScheduler(
    timezone="UTC"
)


def start_scheduler():

    if not scheduler.running:

        scheduler.add_job(
            process_due_tasks,
            trigger="interval",
            seconds=10,
            id="emergency_task_worker",
            replace_existing=True,
            max_instances=1,
            coalesce=True
        )

        scheduler.start()


def stop_scheduler():

    if scheduler.running:
        scheduler.shutdown(wait=False)