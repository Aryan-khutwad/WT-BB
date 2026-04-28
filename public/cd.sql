declare 
	cursor cur1 is
	select roll_no,name from O_rollcall;

	cursor cur2 is
	select roll_no from N_rollcall;

	r number;
	rno number;
	name1 varchar(15);

begin
	open cur1;
	open cur2;

	loop
	fetch cur1 into rno,name1;
	fetch cur2 into r;

	exit when cur1%notfooound;
		insert into N_rollcall values(rno,name1);

	end if;
	end loop;
	close cur1;
	close cur2;
	end;
	/
