
from .database import get_connection


def create_tables():
    db = get_connection()

    cursor = db.cursor()

    tables = [

        """
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            phone VARCHAR(20),
            role ENUM('STUDENT', 'RECRUITER', 'ADMIN') DEFAULT 'STUDENT',
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS student_profiles (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT UNIQUE NOT NULL,
            college_name VARCHAR(255) NOT NULL,
            degree VARCHAR(100),
            branch VARCHAR(100),
            cgpa DECIMAL(4,2),
            graduation_year INT,
            skills JSON,
            resume_file_path VARCHAR(500),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS companies (
            id INT AUTO_INCREMENT PRIMARY KEY,
            company_name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE,
            website VARCHAR(500),
            description TEXT,
            industry VARCHAR(150),
            location VARCHAR(255),
            created_by INT NOT NULL,
            approval_status VARCHAR(30) DEFAULT 'PENDING',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (created_by) REFERENCES users(id)
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS recruiter_profiles (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT UNIQUE NOT NULL,
            company_id INT,
            designation VARCHAR(150),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE,
            FOREIGN KEY (company_id) REFERENCES companies(id)
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS jobs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            company_id INT NOT NULL,
            recruiter_id INT NOT NULL,
            job_title VARCHAR(255) NOT NULL,
            job_type VARCHAR(50) NOT NULL,
            job_description TEXT NOT NULL,
            required_skills JSON,
            eligible_branches JSON,
            minimum_cgpa DECIMAL(4,2) DEFAULT 0,
            eligible_graduation_year INT,
            salary_min DECIMAL(12,2),
            salary_max DECIMAL(12,2),
            job_location VARCHAR(255),
            application_deadline DATE,
            status VARCHAR(30) DEFAULT 'ACTIVE',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (company_id) REFERENCES companies(id),
            FOREIGN KEY (recruiter_id) REFERENCES users(id)
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS applications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            student_id INT NOT NULL,
            job_id INT NOT NULL,
            application_status VARCHAR(30) DEFAULT 'APPLIED',
            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_application (student_id, job_id),
            FOREIGN KEY (student_id) REFERENCES users(id),
            FOREIGN KEY (job_id) REFERENCES jobs(id)
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS interviews (
            id INT AUTO_INCREMENT PRIMARY KEY,
            application_id INT NOT NULL,
            interview_round VARCHAR(100),
            interview_date DATETIME NOT NULL,
            interview_mode VARCHAR(30) NOT NULL,
            meeting_link VARCHAR(500),
            interview_location VARCHAR(255),
            interview_status VARCHAR(30) DEFAULT 'SCHEDULED',
            feedback TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (application_id) REFERENCES applications(id)
        )
        """,

        """
        CREATE TABLE IF NOT EXISTS notifications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            is_read BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        )
        """
    ]

    try:
        for query in tables:
            cursor.execute(query)

        db.commit()
        print("All database tables created successfully!")

    finally:
        cursor.close()
        db.close()
